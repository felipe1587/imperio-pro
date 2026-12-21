/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Security;
using System.Security.AccessControl;
using System.Security.Cryptography;
using System.Security.Principal;
using System.Text;
using System.Reflection;

[assembly: AssemblyTitle("ImperioSandbox")]
[assembly: AssemblyProduct("Imperio Pro")]

/**
 * A native C# helper for the Imperio Pro sandbox on Windows.
 * This helper uses Restricted Tokens and Job Objects to isolate processes.
 * It also supports internal commands for safe file I/O within the sandbox.
 */
public class ImperioSandbox {
    // --- P/Invoke Constants and Structures ---
    private const int JobObjectExtendedLimitInformation = 9;
    private const int JobObjectNetRateControlInformation = 32;
    private const uint JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE = 0x00002000;
    private const uint JOB_OBJECT_LIMIT_DIE_ON_UNHANDLED_EXCEPTION = 0x00000400;
    private const uint JOB_OBJECT_LIMIT_ACTIVE_PROCESS = 0x00000008;
    private const uint JOB_OBJECT_LIMIT_PROCESS_MEMORY = 0x00000100;
    private const uint JOB_OBJECT_LIMIT_JOB_MEMORY = 0x00000200;

    // Generous anti-fork-bomb / anti-memory-exhaustion bounds for the
    // job. They are deliberately far above a normal build or test run
    // (hundreds of processes, several GiB in one process) so they only
    // stop runaway sandboxed processes; tightening them is a product
    // decision. No CPU-time limit: a long legitimate command must not
    // be killed by the sandbox.
    private const uint MaxActiveProcesses = 512;
    private const ulong ProcessMemoryLimitBytes = 8UL * 1024 * 1024 * 1024;
    private const ulong JobMemoryLimitBytes = 16UL * 1024 * 1024 * 1024;

    // Manifest authentication. The manager writes the forbidden /
    // allowed manifests into a per-run %TEMP% directory and passes a
    // fresh random key in this environment variable; each manifest
    // ends with an HMAC-SHA256 line over its payload (see
    // VerifyManifestMac). A concurrent process that can write the
    // temp directory therefore cannot silently drop forbidden paths
    // or add allowed ones between the manager writing the manifest
    // and this helper reading it. The helper removes the key from
    // its own environment before spawning the sandboxed command, so
    // the key never reaches the sandboxed process. Keep the name and
    // prefix in sync with windowsSandboxManifest.ts.
    private const string ManifestKeyEnv = "IMPERIO_SANDBOX_MANIFEST_KEY";
    private const string ManifestMacPrefix = "#imperio-manifest-hmac-sha256:";
    
    private const int TokenIntegrityLevel = 25;
    private const uint SE_GROUP_INTEGRITY = 0x00000020;
    private const uint TOKEN_ALL_ACCESS = 0xF01FF;
    private const uint DISABLE_MAX_PRIVILEGE = 0x1;
    
    private const int SE_FILE_OBJECT = 1;
    private const uint LABEL_SECURITY_INFORMATION = 0x00000010;

    [StructLayout(LayoutKind.Sequential)]
    struct JOBOBJECT_BASIC_LIMIT_INFORMATION {
        public Int64 PerProcessUserTimeLimit;
        public Int64 PerJobUserTimeLimit;
        public uint LimitFlags;
        public UIntPtr MinimumWorkingSetSize;
        public UIntPtr MaximumWorkingSetSize;
        public uint ActiveProcessLimit;
        public UIntPtr Affinity;
        public uint PriorityClass;
        public uint SchedulingClass;
    }

    [StructLayout(LayoutKind.Sequential)]
    struct JOBOBJECT_EXTENDED_LIMIT_INFORMATION {
        public JOBOBJECT_BASIC_LIMIT_INFORMATION BasicLimitInformation;
        public IO_COUNTERS IoInfo;
        public UIntPtr ProcessMemoryLimit;
        public UIntPtr JobMemoryLimit;
        public UIntPtr PeakProcessMemoryUsed;
        public UIntPtr PeakJobMemoryUsed;
    }

    [StructLayout(LayoutKind.Sequential)]
    struct IO_COUNTERS {
        public ulong ReadOperationCount;
        public ulong WriteOperationCount;
        public ulong OtherOperationCount;
        public ulong ReadTransferCount;
        public ulong WriteTransferCount;
        public ulong OtherTransferCount;
    }

    [StructLayout(LayoutKind.Sequential)]
    struct JOBOBJECT_NET_RATE_CONTROL_INFORMATION {
        public ulong MaxBandwidth;
        public uint ControlFlags;
        public byte DscpTag;
    }

    [StructLayout(LayoutKind.Sequential)]
    struct STARTUPINFO {
        public uint cb;
        public string lpReserved;
        public string lpDesktop;
        public string lpTitle;
        public uint dwX;
        public uint dwY;
        public uint dwXSize;
        public uint dwYSize;
        public uint dwXCountChars;
        public uint dwYCountChars;
        public uint dwFillAttribute;
        public uint dwFlags;
        public short wShowWindow;
        public short cbReserved2;
        public IntPtr lpReserved2;
        public IntPtr hStdInput;
        public IntPtr hStdOutput;
        public IntPtr hStdError;
    }

    [StructLayout(LayoutKind.Sequential)]
    struct PROCESS_INFORMATION {
        public IntPtr hProcess;
        public IntPtr hThread;
        public uint dwProcessId;
        public uint dwThreadId;
    }

    [StructLayout(LayoutKind.Sequential)]
    struct SID_AND_ATTRIBUTES {
        public IntPtr Sid;
        public uint Attributes;
    }

    [StructLayout(LayoutKind.Sequential)]
    struct TOKEN_MANDATORY_LABEL {
        public SID_AND_ATTRIBUTES Label;
    }

    // --- Kernel32 P/Invokes ---
    [DllImport("kernel32.dll", SetLastError = true)]
    static extern IntPtr CreateJobObject(IntPtr lpJobAttributes, string lpName);

    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool SetInformationJobObject(IntPtr hJob, int JobObjectInfoClass, IntPtr lpJobObjectInfo, uint cbJobObjectInfoLength);

    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool QueryInformationJobObject(IntPtr hJob, int JobObjectInfoClass, IntPtr lpJobObjectInfo, uint cbJobObjectInfoLength, IntPtr lpReturnLength);

    [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    static extern uint GetFinalPathNameByHandle(IntPtr hFile, [Out] StringBuilder lpszFilePath, uint cchFilePath, uint dwFlags);

    [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    static extern IntPtr CreateFile(string lpFileName, uint dwDesiredAccess, uint dwShareMode, IntPtr lpSecurityAttributes, uint dwCreationDisposition, uint dwFlagsAndAttributes, IntPtr hTemplateFile);

    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool AssignProcessToJobObject(IntPtr hJob, IntPtr hProcess);

    [DllImport("kernel32.dll", SetLastError = true)]
    static extern uint ResumeThread(IntPtr hThread);

    [DllImport("kernel32.dll", SetLastError = true)]
    static extern IntPtr GetCurrentProcess();

    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool CloseHandle(IntPtr hObject);

    [DllImport("kernel32.dll", SetLastError = true)]
    static extern IntPtr GetStdHandle(int nStdHandle);

    [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Auto)]
    static extern uint GetLongPathName(string lpszShortPath, [Out] StringBuilder lpszLongPath, uint cchBuffer);

    [DllImport("kernel32.dll", SetLastError = true)]
    static extern IntPtr LocalFree(IntPtr hMem);

    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool TerminateProcess(IntPtr hProcess, uint uExitCode);

    [DllImport("kernel32.dll", SetLastError = true)]
    static extern uint WaitForSingleObject(IntPtr hHandle, uint dwMilliseconds);

    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool GetExitCodeProcess(IntPtr hProcess, out uint lpExitCode);

    // --- Advapi32 P/Invokes ---
    [DllImport("advapi32.dll", SetLastError = true)]
    static extern bool OpenProcessToken(IntPtr ProcessHandle, uint DesiredAccess, out IntPtr TokenHandle);

    [DllImport("advapi32.dll", SetLastError = true)]
    static extern bool DuplicateTokenEx(IntPtr hExistingToken, uint dwDesiredAccess, IntPtr lpTokenAttributes, uint ImpersonationLevel, uint TokenType, out IntPtr phNewToken);

    [DllImport("advapi32.dll", SetLastError = true)]
    static extern bool CreateRestrictedToken(IntPtr ExistingTokenHandle, uint Flags, uint DisableSidCount, IntPtr SidsToDisable, uint DeletePrivilegeCount, IntPtr PrivilegesToDelete, uint RestrictedSidCount, IntPtr SidsToRestrict, out IntPtr NewTokenHandle);

    [DllImport("advapi32.dll", CharSet = CharSet.Auto, SetLastError = true)]
    static extern bool CreateProcessAsUser(IntPtr hToken, string lpApplicationName, string lpCommandLine, IntPtr lpProcessAttributes, IntPtr lpThreadAttributes, bool bInheritHandles, uint dwCreationFlags, IntPtr lpEnvironment, string lpCurrentDirectory, ref STARTUPINFO lpStartupInfo, out PROCESS_INFORMATION lpProcessInformation);

    [DllImport("advapi32.dll", SetLastError = true)]
    static extern bool ImpersonateLoggedOnUser(IntPtr hToken);

    [DllImport("advapi32.dll", SetLastError = true)]
    static extern bool RevertToSelf();

    [DllImport("advapi32.dll", SetLastError = true, CharSet = CharSet.Auto)]
    static extern bool ConvertStringSidToSid(string StringSid, out IntPtr ptrSid);

    [DllImport("advapi32.dll", SetLastError = true)]
    static extern bool SetTokenInformation(IntPtr TokenHandle, int TokenInformationClass, IntPtr TokenInformation, uint TokenInformationLength);

    [DllImport("advapi32.dll", SetLastError = true, CharSet = CharSet.Auto)]
    static extern bool ConvertStringSecurityDescriptorToSecurityDescriptor(string StringSecurityDescriptor, uint StringSDRevision, out IntPtr SecurityDescriptor, out uint SecurityDescriptorSize);

    [DllImport("advapi32.dll", SetLastError = true, CharSet = CharSet.Auto)]
    static extern uint SetNamedSecurityInfo(string pObjectName, int ObjectType, uint SecurityInfo, IntPtr psidOwner, IntPtr psidGroup, IntPtr pDacl, IntPtr pSacl);

    [DllImport("advapi32.dll", SetLastError = true)]
    static extern bool GetSecurityDescriptorSacl(IntPtr pSecurityDescriptor, out bool lpbSaclPresent, out IntPtr pSacl, out bool lpbSaclDefaulted);

    // --- Main Entry Point ---
    static int Main(string[] args) {
        if (args.Length < 3) {
            Console.Error.WriteLine("Usage: ImperioSandbox.exe <network:0|1> <cwd> --forbidden-manifest <path> --allowed-manifest <path> <command> [args...]");
            Console.Error.WriteLine("Internal commands: __read <path>, __write <path>");
            return 1;
        }

        if (args[0] != "0" && args[0] != "1") {
            Console.Error.WriteLine("Error: network flag must be 0 or 1, got: " + args[0]);
            return 1;
        }
        bool networkAccess = args[0] == "1";
        string cwd = args[1];
        // Take the manifest key out of the environment immediately:
        // the sandboxed command inherits this process's environment,
        // and it must never see the key that authenticates manifests.
        string manifestKey = TakeManifestKeyFromEnvironment();
        HashSet<string> forbiddenPaths = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        HashSet<string> allowedPaths = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        int argIndex = 2;

        // 1. Parse Command Line Arguments & Manifests. A manifest flag
        // without a value, or a manifest that cannot be read, fails
        // closed: silently dropping the forbidden manifest would run
        // the command with no deny ACLs and no forbidden-path checks.
        // Both manifests are mandatory in the manager/helper protocol:
        // running without the forbidden manifest would mean no deny
        // ACLs and no forbidden-path checks at all. Checked before
        // parsing so a protocol error does not consume (delete) a
        // manifest first.
        bool sawForbiddenManifest = false;
        bool sawAllowedManifest = false;
        for (int scan = argIndex; scan + 1 < args.Length; scan += 2) {
            if (args[scan] == "--forbidden-manifest") {
                sawForbiddenManifest = true;
            } else if (args[scan] == "--allowed-manifest") {
                sawAllowedManifest = true;
            } else {
                break;
            }
        }
        if (!sawForbiddenManifest || !sawAllowedManifest) {
            Console.Error.WriteLine("Error: Both --forbidden-manifest and --allowed-manifest are required");
            return 1;
        }
        while (argIndex < args.Length) {
            if (args[argIndex] == "--forbidden-manifest" || args[argIndex] == "--allowed-manifest") {
                if (argIndex + 1 >= args.Length) {
                    Console.Error.WriteLine("Error: Missing value for " + args[argIndex]);
                    return 1;
                }
                bool isForbidden = args[argIndex] == "--forbidden-manifest";
                if (isForbidden) {
                    sawForbiddenManifest = true;
                } else {
                    sawAllowedManifest = true;
                }
                HashSet<string> target = isForbidden ? forbiddenPaths : allowedPaths;
                if (!ParseManifest(args[argIndex + 1], target, manifestKey,
                        isForbidden ? "forbidden" : "allowed")) {
                    return 1;
                }
                argIndex += 2;
            } else {
                break;
            }
        }

        if (argIndex >= args.Length || string.IsNullOrEmpty(args[argIndex])) {
            Console.Error.WriteLine("Error: Missing command");
            return 1;
        }

        // Validate everything that can be checked without side effects
        // before ApplyBulkAcls mutates ACLs/labels on disk: a missing
        // cwd or a malformed internal command must not leave Low
        // Integrity grants behind for a command that never runs.
        if (!Directory.Exists(cwd)) {
            Console.Error.WriteLine("Error: Working directory does not exist: " + cwd);
            return 1;
        }
        if (args[argIndex] == "__read" || args[argIndex] == "__write") {
            if (argIndex + 2 != args.Length) {
                Console.Error.WriteLine("Error: " + args[argIndex] + " expects exactly one path argument");
                return 1;
            }
        }

        // 2. Apply Bulk ACLs (deny failures fail closed, see ApplyBulkAcls)
        if (!ApplyBulkAcls(allowedPaths, forbiddenPaths)) {
            return 1;
        }

        string command = args[argIndex];

        IntPtr hToken = IntPtr.Zero;
        IntPtr hRestrictedToken = IntPtr.Zero;
        IntPtr hJob = IntPtr.Zero;
        PROCESS_INFORMATION pi = new PROCESS_INFORMATION();

        try {
            // 3. Duplicate Primary Token and Create Restricted Token
            if (!OpenProcessToken(GetCurrentProcess(), TOKEN_ALL_ACCESS, out hToken)) {
                Console.Error.WriteLine("Error: OpenProcessToken failed (" + Marshal.GetLastWin32Error() + ")");
                return 1;
            }

            if (!CreateRestrictedToken(hToken, DISABLE_MAX_PRIVILEGE, 0, IntPtr.Zero, 0, IntPtr.Zero, 0, IntPtr.Zero, out hRestrictedToken)) {
                Console.Error.WriteLine("Error: CreateRestrictedToken failed (" + Marshal.GetLastWin32Error() + ")");
                return 1;
            }

            // 4. Lower Integrity Level to "Low" (S-1-16-4096)
            IntPtr lowIntegritySid = IntPtr.Zero;
            if (!ConvertStringSidToSid("S-1-16-4096", out lowIntegritySid)) {
                // Fail closed: without the Low integrity level the restricted
                // token would run at the caller's integrity level.
                Console.Error.WriteLine("Error: ConvertStringSidToSid failed (" + Marshal.GetLastWin32Error() + ")");
                return 1;
            }
            try {
                TOKEN_MANDATORY_LABEL tml = new TOKEN_MANDATORY_LABEL();
                tml.Label.Sid = lowIntegritySid;
                tml.Label.Attributes = SE_GROUP_INTEGRITY;
                int tmlSize = Marshal.SizeOf(tml);
                IntPtr pTml = Marshal.AllocHGlobal(tmlSize);
                try {
                    Marshal.StructureToPtr(tml, pTml, false);
                    if (!SetTokenInformation(hRestrictedToken, TokenIntegrityLevel, pTml, (uint)tmlSize)) {
                        Console.Error.WriteLine("Error: SetTokenInformation failed (" + Marshal.GetLastWin32Error() + ")");
                        return 1;
                    }
                } finally {
                    Marshal.FreeHGlobal(pTml);
                }
            } finally {
                LocalFree(lowIntegritySid);
            }

            // 5. Setup Job Object
            hJob = CreateJobObject(IntPtr.Zero, null);
            if (hJob == IntPtr.Zero) {
                Console.Error.WriteLine("Error: CreateJobObject failed (" + Marshal.GetLastWin32Error() + ")");
                return 1;
            }

            JOBOBJECT_EXTENDED_LIMIT_INFORMATION jobLimits = BuildJobLimits();

            IntPtr lpJobLimits = Marshal.AllocHGlobal(Marshal.SizeOf(jobLimits));
            try {
                Marshal.StructureToPtr(jobLimits, lpJobLimits, false);
                if (!SetInformationJobObject(hJob, JobObjectExtendedLimitInformation, lpJobLimits, (uint)Marshal.SizeOf(jobLimits))) {
                    Console.Error.WriteLine("Error: SetInformationJobObject(Limits) failed (" + Marshal.GetLastWin32Error() + ")");
                    return 1;
                }
                // Read the limits back: a set that silently did not
                // take effect must not run the command unbounded.
                if (!QueryInformationJobObject(hJob, JobObjectExtendedLimitInformation, lpJobLimits, (uint)Marshal.SizeOf(jobLimits), IntPtr.Zero)) {
                    Console.Error.WriteLine("Error: QueryInformationJobObject(Limits) failed (" + Marshal.GetLastWin32Error() + ")");
                    return 1;
                }
                JOBOBJECT_EXTENDED_LIMIT_INFORMATION actualJobLimits =
                    (JOBOBJECT_EXTENDED_LIMIT_INFORMATION)Marshal.PtrToStructure(lpJobLimits, typeof(JOBOBJECT_EXTENDED_LIMIT_INFORMATION));
                if (!VerifyJobLimits(jobLimits, actualJobLimits)) {
                    Console.Error.WriteLine("Error: Job limits did not take effect as requested");
                    return 1;
                }
            } finally {
                Marshal.FreeHGlobal(lpJobLimits);
            }

            if (!networkAccess) {
                // 1 byte/second outbound. MaxBandwidth = 0 is NOT used:
                // its semantics are not documented by Microsoft (it
                // could mean invalid or unlimited), so claiming zero
                // network from it without a Windows machine to prove
                // it would be a guess. 1 B/s is the documented-shape
                // minimum; it throttles outbound traffic only.
                JOBOBJECT_NET_RATE_CONTROL_INFORMATION netLimits = BuildNetRateLimits();

                IntPtr lpNetLimits = Marshal.AllocHGlobal(Marshal.SizeOf(netLimits));
                try {
                    Marshal.StructureToPtr(netLimits, lpNetLimits, false);
                    if (!SetInformationJobObject(hJob, JobObjectNetRateControlInformation, lpNetLimits, (uint)Marshal.SizeOf(netLimits))) {
                        // Fail closed: network was requested off, so running
                        // without the rate limit would silently grant it.
                        Console.Error.WriteLine("Error: SetInformationJobObject(NetRate) failed (" + Marshal.GetLastWin32Error() + ")");
                        return 1;
                    }
                    if (!QueryInformationJobObject(hJob, JobObjectNetRateControlInformation, lpNetLimits, (uint)Marshal.SizeOf(netLimits), IntPtr.Zero)) {
                        Console.Error.WriteLine("Error: QueryInformationJobObject(NetRate) failed (" + Marshal.GetLastWin32Error() + ")");
                        return 1;
                    }
                    JOBOBJECT_NET_RATE_CONTROL_INFORMATION actualNetLimits =
                        (JOBOBJECT_NET_RATE_CONTROL_INFORMATION)Marshal.PtrToStructure(lpNetLimits, typeof(JOBOBJECT_NET_RATE_CONTROL_INFORMATION));
                    if (!VerifyNetRateLimits(netLimits, actualNetLimits)) {
                        Console.Error.WriteLine("Error: Net rate limit did not take effect as requested");
                        return 1;
                    }
                } finally {
                    Marshal.FreeHGlobal(lpNetLimits);
                }
            }

            // 6. Handle Internal Commands or External Process
            if (command == "__read") {
                if (argIndex + 1 >= args.Length) {
                    Console.Error.WriteLine("Error: Missing path for __read");
                    return 1;
                }
                string path = args[argIndex + 1];
                if (!CheckForbidden(path, forbiddenPaths)) return 1;
                return RunInImpersonation(hRestrictedToken, () => {
                    try {
                        using (FileStream fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read)) {
                            // Check the opened object's final path, not
                            // just the spelling that was requested: a
                            // symlink/junction swapped in after
                            // CheckForbidden (or pointing into a
                            // forbidden tree) resolves here, on the
                            // same handle the bytes are read from, so
                            // there is no check/use gap left. No byte
                            // is emitted before this passes.
                            if (!CheckForbiddenFinalPath(fs, forbiddenPaths)) {
                                return 1;
                            }
                            using (Stream stdout = Console.OpenStandardOutput()) {
                                fs.CopyTo(stdout);
                            }
                        }
                        return 0;
                    } catch (Exception e) {
                        Console.Error.WriteLine("Error reading file: " + e.Message);
                        return 1;
                    }
                });
            } else if (command == "__write") {
                if (argIndex + 1 >= args.Length) {
                    Console.Error.WriteLine("Error: Missing path for __write");
                    return 1;
                }
                string path = args[argIndex + 1];
                if (!CheckForbidden(path, forbiddenPaths)) return 1;
                // Before anything is created: OpenOrCreate below
                // would create a new target inside a junction target
                // (or through a broken symlink) before the final-path
                // check on the opened handle could refuse the write.
                if (!CheckWriteTargetBeforeCreate(path, forbiddenPaths)) return 1;

                try {
                    using (MemoryStream ms = new MemoryStream()) {
                        using (Stream stdin = Console.OpenStandardInput()) {
                            stdin.CopyTo(ms);
                        }

                        return RunInImpersonation(hRestrictedToken, () => {
                            // OpenOrCreate, not Create: Create would
                            // truncate the target before the final-path
                            // check, so a symlink/junction swapped in
                            // after CheckForbidden could destroy a
                            // forbidden file even though the write is
                            // then refused. Truncate only after the
                            // opened object's final path passes.
                            using (FileStream fs = new FileStream(path, FileMode.OpenOrCreate, FileAccess.Write, FileShare.None)) {
                                if (!CheckForbiddenFinalPath(fs, forbiddenPaths)) {
                                    return 1;
                                }
                                fs.SetLength(0);
                                ms.Position = 0;
                                ms.CopyTo(fs);
                                fs.Flush();
                            }
                            return 0;
                        });
                    }
                } catch (Exception e) {
                    Console.Error.WriteLine("Error during __write: " + e.Message);
                    return 1;
                }
            }

            // 7. Execute External Process
            STARTUPINFO si = new STARTUPINFO();
            si.cb = (uint)Marshal.SizeOf(si);
            si.dwFlags = 0x00000100; // STARTF_USESTDHANDLES
            si.hStdInput = GetStdHandle(-10);
            si.hStdOutput = GetStdHandle(-11);
            si.hStdError = GetStdHandle(-12);

            string commandLine = "";
            for (int i = argIndex; i < args.Length; i++) {
                if (i > argIndex) commandLine += " ";
                commandLine += QuoteArgument(args[i]);
            }

            // Creation Flags: 0x01000000 (CREATE_BREAKAWAY_FROM_JOB) to allow job assignment if parent is in job
            // 0x00000004 (CREATE_SUSPENDED) to prevent the process from executing before being placed in the job
            uint creationFlags = 0x01000000 | 0x00000004;
            if (!CreateProcessAsUser(hRestrictedToken, null, commandLine, IntPtr.Zero, IntPtr.Zero, true, creationFlags, IntPtr.Zero, cwd, ref si, out pi)) {
                int err = Marshal.GetLastWin32Error();
                Console.Error.WriteLine("Error: CreateProcessAsUser failed (" + err + ") Command: " + commandLine);
                return 1;
            }

            if (!AssignProcessToJobObject(hJob, pi.hProcess)) {
                int err = Marshal.GetLastWin32Error();
                Console.Error.WriteLine("Error: AssignProcessToJobObject failed (" + err + ") Command: " + commandLine);
                TerminateProcess(pi.hProcess, 1);
                return 1;
            }

            if (ResumeThread(pi.hThread) == 0xFFFFFFFF) {
                int err = Marshal.GetLastWin32Error();
                Console.Error.WriteLine("Error: ResumeThread failed (" + err + ")");
                TerminateProcess(pi.hProcess, 1);
                return 1;
            }

            if (WaitForSingleObject(pi.hProcess, 0xFFFFFFFF) != 0) { // WAIT_OBJECT_0
                int err = Marshal.GetLastWin32Error();
                Console.Error.WriteLine("Error: WaitForSingleObject failed (" + err + ")");
                TerminateProcess(pi.hProcess, 1);
                return 1;
            }
            
            uint exitCode = 0;
            if (!GetExitCodeProcess(pi.hProcess, out exitCode)) {
                int err = Marshal.GetLastWin32Error();
                Console.Error.WriteLine("Error: GetExitCodeProcess failed (" + err + ")");
                return 1;
            }

            return (int)exitCode;
        } finally {
            if (hToken != IntPtr.Zero) CloseHandle(hToken);
            if (hRestrictedToken != IntPtr.Zero) CloseHandle(hRestrictedToken);
            if (hJob != IntPtr.Zero) CloseHandle(hJob);
            if (pi.hProcess != IntPtr.Zero) CloseHandle(pi.hProcess);
            if (pi.hThread != IntPtr.Zero) CloseHandle(pi.hThread);
        }
    }

    // --- Helper Methods ---

    // Reads the key the manager passed for manifest authentication
    // and removes it from this process's environment, so the
    // sandboxed command (which inherits the environment) never sees
    // it. Returns null when absent; ParseManifest then fails closed.
    private static string TakeManifestKeyFromEnvironment() {
        string key = Environment.GetEnvironmentVariable(ManifestKeyEnv);
        Environment.SetEnvironmentVariable(ManifestKeyEnv, null);
        return key;
    }

    private static byte[] HexToBytes(string hex) {
        if (hex == null || hex.Length == 0 || hex.Length % 2 != 0) {
            return null;
        }
        byte[] bytes = new byte[hex.Length / 2];
        for (int i = 0; i < bytes.Length; i++) {
            int hi = HexDigit(hex[i * 2]);
            int lo = HexDigit(hex[i * 2 + 1]);
            if (hi < 0 || lo < 0) {
                return null;
            }
            bytes[i] = (byte)((hi << 4) | lo);
        }
        return bytes;
    }

    private static int HexDigit(char c) {
        if (c >= '0' && c <= '9') return c - '0';
        if (c >= 'a' && c <= 'f') return c - 'a' + 10;
        if (c >= 'A' && c <= 'F') return c - 'A' + 10;
        return -1;
    }

    private static bool FixedTimeEquals(byte[] a, byte[] b) {
        if (a == null || b == null || a.Length != b.Length) {
            return false;
        }
        int diff = 0;
        for (int i = 0; i < a.Length; i++) {
            diff |= a[i] ^ b[i];
        }
        return diff == 0;
    }

    // Pure manifest authentication (no I/O) so it can be unit-tested
    // off Windows. Wire format, written by the manager
    // (windowsSandboxManifest.ts): the UTF-8 payload (paths joined
    // with '\n', possibly empty), then '\n', then
    // "#imperio-manifest-hmac-sha256:<hex MAC>", then '\n'. The MAC
    // is HMAC-SHA256, under the per-run key, over the UTF-8 bytes of
    // "imperio-manifest-v2:<kind>\n" + payload: binding it to the
    // manifest kind means the forbidden and allowed files cannot be
    // swapped in the temp directory (both MACs would otherwise still
    // verify). Returns the payload text, or null when the key is
    // missing/short, the MAC line is absent, or the MAC does not
    // match -- every caller fails closed on null, so a tampered or
    // swapped manifest never runs a command with weakened lists.
    private static string VerifyManifestMac(byte[] fileBytes, string keyHex, string kind) {
        byte[] key = HexToBytes(keyHex);
        if (key == null || key.Length < 32 || fileBytes == null) {
            return null;
        }
        string text;
        try {
            text = new UTF8Encoding(false, true).GetString(fileBytes);
        } catch (DecoderFallbackException) {
            return null;
        }
        if (!text.EndsWith("\n")) {
            return null;
        }
        string withoutFinalNewline = text.Substring(0, text.Length - 1);
        int separator = withoutFinalNewline.LastIndexOf('\n');
        if (separator < 0) {
            return null;
        }
        string payload = withoutFinalNewline.Substring(0, separator);
        string macLine = withoutFinalNewline.Substring(separator + 1);
        if (!macLine.StartsWith(ManifestMacPrefix, StringComparison.Ordinal)) {
            return null;
        }
        byte[] expectedMac = HexToBytes(macLine.Substring(ManifestMacPrefix.Length));
        if (expectedMac == null || expectedMac.Length != 32) {
            return null;
        }
        byte[] actualMac;
        using (HMACSHA256 hmac = new HMACSHA256(key)) {
            actualMac = hmac.ComputeHash(new UTF8Encoding(false, true).GetBytes(
                "imperio-manifest-v2:" + kind + "\n" + payload));
        }
        if (!FixedTimeEquals(actualMac, expectedMac)) {
            return null;
        }
        return payload;
    }

    private static bool ParseManifest(string manifestPath, HashSet<string> paths, string manifestKey, string kind) {
        try {
            byte[] fileBytes = File.ReadAllBytes(manifestPath);
            string payload = VerifyManifestMac(fileBytes, manifestKey, kind);
            if (payload == null) {
                Console.Error.WriteLine("Error: Manifest authentication failed: " + manifestPath);
                return false;
            }
            // Consume the manifest: deleting it right after reading
            // keeps the forbidden/allowed lists out of reach of the
            // sandboxed process and shrinks the tamper window for
            // any later reader. Best effort -- the manager's cleanup
            // removes the whole temp directory either way.
            try {
                File.Delete(manifestPath);
            } catch (Exception e) {
                Console.Error.WriteLine("Warning: Failed to delete manifest " + manifestPath + ": " + e.Message);
            }
            foreach (string line in payload.Split('\n')) {
                // No Trim(): leading spaces are a legal part of a
                // Windows file name, and trimming would point the
                // deny/allow ACL at a different path than the manager
                // resolved.
                if (line.Length > 0) {
                    paths.Add(GetNormalizedPath(line));
                }
            }
            return true;
        } catch (Exception e) {
            Console.Error.WriteLine("Error: Failed to read manifest " + manifestPath + ": " + e.Message);
            return false;
        }
    }

    // Pure job-limit construction/verification (no P/Invoke) so the
    // exact flags and values can be unit-tested off Windows; the
    // read-back comparison in Main proves on Windows that the limits
    // actually took effect.
    private static JOBOBJECT_EXTENDED_LIMIT_INFORMATION BuildJobLimits() {
        JOBOBJECT_EXTENDED_LIMIT_INFORMATION limits = new JOBOBJECT_EXTENDED_LIMIT_INFORMATION();
        limits.BasicLimitInformation.LimitFlags =
            JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE |
            JOB_OBJECT_LIMIT_DIE_ON_UNHANDLED_EXCEPTION |
            JOB_OBJECT_LIMIT_ACTIVE_PROCESS |
            JOB_OBJECT_LIMIT_PROCESS_MEMORY |
            JOB_OBJECT_LIMIT_JOB_MEMORY;
        limits.BasicLimitInformation.ActiveProcessLimit = MaxActiveProcesses;
        limits.ProcessMemoryLimit = (UIntPtr)ProcessMemoryLimitBytes;
        limits.JobMemoryLimit = (UIntPtr)JobMemoryLimitBytes;
        return limits;
    }

    private static bool VerifyJobLimits(
        JOBOBJECT_EXTENDED_LIMIT_INFORMATION expected,
        JOBOBJECT_EXTENDED_LIMIT_INFORMATION actual) {
        return (actual.BasicLimitInformation.LimitFlags & expected.BasicLimitInformation.LimitFlags) ==
                   expected.BasicLimitInformation.LimitFlags &&
               actual.BasicLimitInformation.ActiveProcessLimit == expected.BasicLimitInformation.ActiveProcessLimit &&
               actual.ProcessMemoryLimit == expected.ProcessMemoryLimit &&
               actual.JobMemoryLimit == expected.JobMemoryLimit;
    }

    private static JOBOBJECT_NET_RATE_CONTROL_INFORMATION BuildNetRateLimits() {
        JOBOBJECT_NET_RATE_CONTROL_INFORMATION limits = new JOBOBJECT_NET_RATE_CONTROL_INFORMATION();
        limits.MaxBandwidth = 1;
        limits.ControlFlags = 0x1 | 0x2; // ENABLE | MAX_BANDWIDTH
        limits.DscpTag = 0;
        return limits;
    }

    private static bool VerifyNetRateLimits(
        JOBOBJECT_NET_RATE_CONTROL_INFORMATION expected,
        JOBOBJECT_NET_RATE_CONTROL_INFORMATION actual) {
        // Exact MaxBandwidth match: a read-back of 0 has undocumented
        // semantics and must not be accepted as "network off".
        return (actual.ControlFlags & expected.ControlFlags) == expected.ControlFlags &&
               actual.MaxBandwidth == expected.MaxBandwidth;
    }

    // Returns false when a deny ACL for an existing forbidden path could
    // not be applied: the caller must not run the command, because the
    // Low Integrity process could then reach that path. Allow/label
    // failures stay warnings (they only reduce what the sandboxed
    // process can write; mandatory integrity still blocks write-up).
    private static bool ApplyBulkAcls(HashSet<string> allowedPaths, HashSet<string> forbiddenPaths) {
        SecurityIdentifier lowSid;
        try {
            lowSid = new SecurityIdentifier("S-1-16-4096");
        } catch (Exception e) {
            Console.Error.WriteLine("Error: Failed to resolve Low Integrity SID: " + e.Message);
            return false;
        }
        bool denyOk = true;

        // 1. Apply Deny Rules
        foreach (string path in forbiddenPaths) {
            try {
                if (File.Exists(path)) {
                    FileSecurity fs = File.GetAccessControl(path);
                    fs.AddAccessRule(new FileSystemAccessRule(lowSid, FileSystemRights.FullControl, AccessControlType.Deny));
                    File.SetAccessControl(path, fs);
                } else if (Directory.Exists(path)) {
                    DirectorySecurity ds = Directory.GetAccessControl(path);
                    ds.AddAccessRule(new FileSystemAccessRule(lowSid, FileSystemRights.FullControl, InheritanceFlags.ContainerInherit | InheritanceFlags.ObjectInherit, PropagationFlags.None, AccessControlType.Deny));
                    Directory.SetAccessControl(path, ds);
                }
            } catch (Exception e) {
                Console.Error.WriteLine("Error: Failed to apply deny ACL to " + path + ": " + e.Message);
                denyOk = false;
            }
        }

        // 2. Pre-calculate Security Descriptors for Allow Rules
        IntPtr pSdDir = IntPtr.Zero;
        IntPtr pSdFile = IntPtr.Zero;
        IntPtr pSaclDir = IntPtr.Zero;
        IntPtr pSaclFile = IntPtr.Zero;
        uint sdSize = 0;
        bool saclPresent = false;
        bool saclDefaulted = false;

        if (ConvertStringSecurityDescriptorToSecurityDescriptor("S:(ML;OICI;NW;;;LW)", 1, out pSdDir, out sdSize)) {
            GetSecurityDescriptorSacl(pSdDir, out saclPresent, out pSaclDir, out saclDefaulted);
        }
        if (ConvertStringSecurityDescriptorToSecurityDescriptor("S:(ML;;NW;;;LW)", 1, out pSdFile, out sdSize)) {
            GetSecurityDescriptorSacl(pSdFile, out saclPresent, out pSaclFile, out saclDefaulted);
        }

        // 3. Apply Allow Rules
        foreach (string path in allowedPaths) {
            if (IsForbiddenPath(path, forbiddenPaths)) {
                Console.Error.WriteLine("Warning: Refusing allow ACL inside forbidden path: " + path);
                continue;
            }
            try {
                bool isDir = Directory.Exists(path);
                if (isDir) {
                    DirectorySecurity ds = Directory.GetAccessControl(path);
                    ds.AddAccessRule(new FileSystemAccessRule(lowSid, FileSystemRights.Modify, InheritanceFlags.ContainerInherit | InheritanceFlags.ObjectInherit, PropagationFlags.None, AccessControlType.Allow));
                    Directory.SetAccessControl(path, ds);
                } else if (File.Exists(path)) {
                    FileSecurity fs = File.GetAccessControl(path);
                    fs.AddAccessRule(new FileSystemAccessRule(lowSid, FileSystemRights.Modify, AccessControlType.Allow));
                    File.SetAccessControl(path, fs);
                } else {
                    continue;
                }

                // Ensure we use the 8.3 long-name equivalent for robust security checks per guidelines.
                // On failure (or a path longer than the buffer) fall back to
                // the path itself instead of an empty/truncated name.
                string longPath = TryGetLongPath(path) ?? path;
                
                IntPtr pSacl = isDir ? pSaclDir : pSaclFile;
                if (pSacl != IntPtr.Zero) {
                    uint result = SetNamedSecurityInfo(longPath, SE_FILE_OBJECT, LABEL_SECURITY_INFORMATION, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero, pSacl);
                    if (result != 0) {
                        Console.Error.WriteLine("Warning: SetNamedSecurityInfo failed for " + longPath + " with error " + result);
                    }
                }
            } catch (Exception e) {
                Console.Error.WriteLine("Warning: Failed to apply allow ACL to " + path + ": " + e.Message);
            }
        }

        if (pSdDir != IntPtr.Zero) LocalFree(pSdDir);
        if (pSdFile != IntPtr.Zero) LocalFree(pSdFile);
        return denyOk;
    }

    private static int RunInImpersonation(IntPtr hToken, Func<int> action) {
        if (!ImpersonateLoggedOnUser(hToken)) {
            Console.Error.WriteLine("Error: ImpersonateLoggedOnUser failed (" + Marshal.GetLastWin32Error() + ")");
            return 1;
        }
        try {
            return action();
        } finally {
            if (!RevertToSelf()) {
                // The process exits right after the internal command,
                // so a failed revert cannot leak the Low Integrity
                // impersonation into a child; still surface it.
                Console.Error.WriteLine("Warning: RevertToSelf failed (" + Marshal.GetLastWin32Error() + ")");
            }
        }
    }

    // Long-name form of an existing path, or null when it cannot be
    // resolved (path does not exist, buffer race, or -- off Windows,
    // in unit tests -- kernel32 is absent). Never throws for a
    // missing path: callers fall back to the full path.
    private static string TryGetLongPath(string path) {
        try {
            StringBuilder longPath = new StringBuilder(1024);
            uint result = GetLongPathName(path, longPath, (uint)longPath.Capacity);
            if (result >= longPath.Capacity) {
                // Buffer too small: result is the required size
                // including the terminator. Retry once so long paths
                // still resolve their 8.3 long name instead of
                // comparing in short form.
                longPath = new StringBuilder((int)result);
                result = GetLongPathName(path, longPath, (uint)longPath.Capacity);
            }
            if (result > 0 && result < longPath.Capacity) {
                return longPath.ToString();
            }
            return null;
        } catch (DllNotFoundException) {
            return null;
        } catch (EntryPointNotFoundException) {
            return null;
        }
    }

    private static string GetNormalizedPath(string path) {
        string fullPath = Path.GetFullPath(path);
        string longPath = TryGetLongPath(fullPath);
        if (longPath != null) {
            return longPath;
        }
        // The path itself may not exist yet (__write target, forbidden
        // path not created): GetLongPathName fails for it, and the
        // raw full path could spell an existing parent in 8.3 short
        // form ("SECRET~1") that never string-matches the forbidden
        // long name. Resolve the longest existing ancestor to its
        // long name and re-attach the non-existent remainder.
        string ancestor = fullPath;
        string remainder = "";
        while (true) {
            string parent = Path.GetDirectoryName(ancestor);
            if (parent == null || parent == ancestor) {
                return fullPath;
            }
            remainder = Path.DirectorySeparatorChar + Path.GetFileName(ancestor) + remainder;
            ancestor = parent;
            if (Directory.Exists(ancestor) || File.Exists(ancestor)) {
                string longAncestor = TryGetLongPath(ancestor);
                if (longAncestor == null) {
                    return fullPath;
                }
                if (longAncestor.EndsWith("\\")) {
                    longAncestor = longAncestor.TrimEnd('\\');
                }
                return longAncestor + remainder;
            }
        }
    }

    // Returns false (after reporting) when the path is forbidden, so
    // __read/__write fail with a clean exit code instead of an unhandled
    // UnauthorizedAccessException stack trace.
    private static bool CheckForbidden(string path, HashSet<string> forbiddenPaths) {
        if (IsForbiddenPath(GetNormalizedPath(path), forbiddenPaths)) {
            Console.Error.WriteLine("Error: Access to forbidden path is denied: " + path);
            return false;
        }
        return true;
    }

    // Final DOS path of an already-open file (resolving symlinks and
    // junctions), or null when it cannot be determined. Flags 0 =
    // FILE_NAME_NORMALIZED | VOLUME_NAME_DOS, so the result is a
    // drive-letter path (in \\?\ form, which NormalizeForComparison
    // already handles), not a volume-GUID path that would never
    // string-match a forbidden root. Never throws for a missing
    // kernel32 (off Windows, in unit tests): callers fail closed.
    private static string TryGetFinalPath(FileStream stream) {
        return TryGetFinalPath(stream.SafeFileHandle.DangerousGetHandle());
    }

    private static string TryGetFinalPath(IntPtr handle) {
        try {
            StringBuilder buffer = new StringBuilder(1024);
            uint result = GetFinalPathNameByHandle(handle, buffer, (uint)buffer.Capacity, 0);
            if (result >= buffer.Capacity) {
                buffer = new StringBuilder((int)result);
                result = GetFinalPathNameByHandle(handle, buffer, (uint)buffer.Capacity, 0);
            }
            if (result > 0 && result < buffer.Capacity) {
                return buffer.ToString();
            }
            return null;
        } catch (DllNotFoundException) {
            return null;
        } catch (EntryPointNotFoundException) {
            return null;
        }
    }

    // Forbidden check on the opened object itself. Fails closed when
    // the final path cannot be determined: __read/__write must not
    // proceed on a target whose real location is unknown. A hard
    // link to a forbidden file still resolves to the link's own
    // path; the deny ACL on the file object is the backstop there.
    private static bool CheckForbiddenFinalPath(FileStream stream, HashSet<string> forbiddenPaths) {
        string finalPath = TryGetFinalPath(stream);
        if (finalPath == null) {
            Console.Error.WriteLine("Error: Could not resolve final path of opened file");
            return false;
        }
        if (IsForbiddenPath(finalPath, forbiddenPaths)) {
            Console.Error.WriteLine("Error: Access to forbidden path is denied: " + finalPath);
            return false;
        }
        return true;
    }

    // Pure decision for __write through a reparse point whose target
    // does not exist: OpenOrCreate would create the target file
    // before the final-path check runs, so a broken symlink/junction
    // pointing into a forbidden tree gets a file created there even
    // though the write is then refused. Refuse instead; writing a
    // new file through a broken link is not a supported flow.
    private static bool ShouldRefuseBrokenReparseWrite(bool isReparsePoint, bool targetExists) {
        return isReparsePoint && !targetExists;
    }

    private static bool IsBrokenReparsePoint(string path) {
        try {
            FileAttributes attributes = File.GetAttributes(path);
            if ((attributes & FileAttributes.ReparsePoint) == 0) {
                return false;
            }
            return ShouldRefuseBrokenReparseWrite(true,
                File.Exists(path) || Directory.Exists(path));
        } catch (Exception) {
            // No object at the path (or it cannot be inspected): the
            // parent final-path check below is the guard for a plain
            // new file, and the open itself fails closed otherwise.
            return false;
        }
    }

    // Pure parent check for a not-yet-existing __write target: the
    // file would be created at parentFinalPath + fileName, so that
    // joined path is what must stay out of the forbidden trees.
    private static bool IsForbiddenParentPath(string parentFinalPath, string fileName, HashSet<string> forbiddenPaths) {
        if (parentFinalPath == null || string.IsNullOrEmpty(fileName)) {
            return true;
        }
        string joined = parentFinalPath.EndsWith("\\")
            ? parentFinalPath + fileName
            : parentFinalPath + "\\" + fileName;
        return IsForbiddenPath(joined, forbiddenPaths);
    }

    // Final DOS path of an existing directory (resolving junctions),
    // or null when it cannot be determined. FILE_FLAG_BACKUP_SEMANTICS
    // (0x02000000) is required to open a directory handle;
    // OPEN_EXISTING (3) never creates anything. Callers fail closed
    // on null: __write must not create a file whose real parent
    // directory is unknown, because OpenOrCreate would create it
    // inside a junction target before the final-path check runs.
    private static string TryGetFinalPathForDirectory(string directoryPath) {
        IntPtr handle = IntPtr.Zero;
        try {
            handle = CreateFile(directoryPath, 0, 0x00000001 | 0x00000002 | 0x00000004,
                IntPtr.Zero, 3, 0x02000000, IntPtr.Zero);
            if (handle == IntPtr.Zero || handle == new IntPtr(-1)) {
                return null;
            }
            return TryGetFinalPath(handle);
        } catch (DllNotFoundException) {
            return null;
        } catch (EntryPointNotFoundException) {
            return null;
        } finally {
            if (handle != IntPtr.Zero && handle != new IntPtr(-1)) {
                CloseHandle(handle);
            }
        }
    }

    // Pre-creation guard for __write: refuses a broken reparse point
    // and, when the target does not exist yet, verifies the parent
    // directory's final path before OpenOrCreate can create the file
    // inside a junction target. An existing target needs no parent
    // check: OpenOrCreate does not truncate it, and the final-path
    // check on the opened handle runs before SetLength.
    private static bool CheckWriteTargetBeforeCreate(string path, HashSet<string> forbiddenPaths) {
        if (IsBrokenReparsePoint(path)) {
            Console.Error.WriteLine("Error: Refusing __write through a broken symlink/junction: " + path);
            return false;
        }
        if (File.Exists(path) || Directory.Exists(path)) {
            return true;
        }
        string fullPath = Path.GetFullPath(path);
        string parent = Path.GetDirectoryName(fullPath);
        string fileName = Path.GetFileName(fullPath);
        if (parent == null || string.IsNullOrEmpty(fileName)) {
            Console.Error.WriteLine("Error: Could not resolve parent directory of __write target: " + path);
            return false;
        }
        string parentFinalPath = TryGetFinalPathForDirectory(parent);
        if (parentFinalPath == null) {
            Console.Error.WriteLine("Error: Could not resolve final path of __write parent directory: " + parent);
            return false;
        }
        if (IsForbiddenParentPath(parentFinalPath, fileName, forbiddenPaths)) {
            Console.Error.WriteLine("Error: Access to forbidden path is denied: " + path);
            return false;
        }
        return true;
    }

    // Pure path comparison (no P/Invoke) so it can be unit-tested off
    // Windows. Both sides are expected to be full paths. Win32 alias
    // spellings of the same object must compare equal, or __read /
    // __write (and the allow-inside-forbidden refusal) can be bypassed
    // by spelling alone: extended-length (\\?\C:\...) and device
    // (\\.\C:\...) prefixes, \\?\UNC\..., alternate data streams
    // ("file::$DATA"), trailing dots/spaces per component (Win32
    // strips them: "secret.\f" opens "secret\f"), duplicate
    // separators, forward slashes, a trailing separator on the
    // forbidden root (including a drive root like "C:\\"), and dot
    // components: "."/".." and their trailing-dot/space spellings
    // (".. \", "...") traverse in Win32, so they are collapsed here
    // instead of being kept as literal names that never string-match
    // a forbidden root ("C:\\ws\\sub\\.. \\secret" opens
    // "C:\\ws\\secret"). Mirrors normalizeWindowsPath in
    // windowsSandboxPaths.ts; keep the two in sync.
    private static string NormalizeForComparison(string path) {
        string p = path.Replace('/', '\\');
        if (p.StartsWith("\\\\?\\UNC\\", StringComparison.OrdinalIgnoreCase)) {
            p = "\\\\" + p.Substring(8);
        } else if (p.StartsWith("\\\\?\\", StringComparison.Ordinal) ||
                   p.StartsWith("\\\\.\\", StringComparison.Ordinal)) {
            p = p.Substring(4);
        }
        bool unc = p.StartsWith("\\\\", StringComparison.Ordinal);
        bool rooted = p.StartsWith("\\", StringComparison.Ordinal);
        string[] parts = p.Split('\\');
        List<string> components = new List<string>();
        // Components that a ".." must never pop: the drive ("C:") or
        // the UNC server+share. Popping past the root stays at the
        // root, matching Win32 ("C:\..\x" is "C:\x").
        int rootComponents = 0;
        foreach (string part in parts) {
            if (part.Length == 0) {
                continue; // duplicate / leading / trailing separator
            }
            if (components.Count == 0 && part.Length == 2 && part[1] == ':') {
                components.Add(part);
                rootComponents = 1;
                continue;
            }
            string component = part;
            int ads = component.IndexOf(':');
            if (ads > 0) {
                component = component.Substring(0, ads);
            }
            string trimmed = component.TrimEnd('.', ' ');
            if (trimmed.Length == 0) {
                // All dots/spaces: "." spellings stay in place, ".."
                // spellings (including ".. " and "...", whose
                // trailing dots/spaces Win32 strips before
                // traversal) go to the parent. Treating "..." as a
                // parent is the fail-closed direction for a
                // forbidden check even where a given Win32 layer
                // would keep it literal.
                int dots = 0;
                foreach (char c in component) {
                    if (c == '.') dots++;
                }
                if (dots >= 2) {
                    if (components.Count > rootComponents &&
                        components[components.Count - 1] != "..") {
                        components.RemoveAt(components.Count - 1);
                    } else if (!rooted && rootComponents == 0) {
                        components.Add(".."); // relative: keep traversal
                    }
                }
                continue;
            }
            components.Add(trimmed);
            if (unc && components.Count <= 2) {
                rootComponents = components.Count;
            }
        }
        string joined = string.Join("\\", components.ToArray());
        if (joined.Length == 0 && p.StartsWith("\\", StringComparison.Ordinal)) {
            return "\\"; // bare root of the current drive
        }
        if (unc) {
            joined = "\\\\" + joined;
        } else if (joined.Length == 2 && joined[1] == ':') {
            joined = joined + "\\"; // drive root "C:\\", not "C:"
        }
        return joined;
    }

    private static bool IsForbiddenPath(string fullPath, HashSet<string> forbiddenPaths) {
        string candidate = NormalizeForComparison(fullPath);
        foreach (string forbidden in forbiddenPaths) {
            string root = NormalizeForComparison(forbidden);
            if (root.Length == 0) {
                continue;
            }
            if (candidate.Equals(root, StringComparison.OrdinalIgnoreCase)) {
                return true;
            }
            string prefix = root.EndsWith("\\") ? root : root + "\\";
            if (candidate.StartsWith(prefix, StringComparison.OrdinalIgnoreCase)) {
                return true;
            }
        }
        return false;
    }

    private static string QuoteArgument(string arg) {
        if (string.IsNullOrEmpty(arg)) return "\"\"";

        bool needsQuotes = false;
        foreach (char c in arg) {
            if (char.IsWhiteSpace(c) || c == '\"') {
                needsQuotes = true;
                break;
            }
        }

        if (!needsQuotes) return arg;

        StringBuilder sb = new StringBuilder();
        sb.Append('\"');
        for (int i = 0; i < arg.Length; i++) {
            char c = arg[i];
            if (c == '\"') {
                sb.Append("\\\"");
            } else if (c == '\\') {
                int backslashCount = 0;
                while (i < arg.Length && arg[i] == '\\') {
                    backslashCount++;
                    i++;
                }

                if (i == arg.Length) {
                    sb.Append('\\', backslashCount * 2);
                } else if (arg[i] == '\"') {
                    sb.Append('\\', backslashCount * 2 + 1);
                    sb.Append('\"');
                } else {
                    sb.Append('\\', backslashCount);
                    sb.Append(arg[i]);
                }
            } else {
                sb.Append(c);
            }
        }
        sb.Append('\"');
        return sb.ToString();
    }
}