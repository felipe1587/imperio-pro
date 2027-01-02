/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Catálogo completo de ferramentas do Kali Linux por categoria oficial.
 *
 * Fonte oficial consultada em 2027-01-02:
 * - Categorias: https://www.kali.org/tools/
 * - Lista completa: https://www.kali.org/tools/all-tools/
 *
 * Cada entrada traz nome/comando no Kali, categorias oficiais em que a
 * página do Kali lista a ferramenta e o link da página oficial dela.
 * Ferramenta em mais de uma categoria aparece uma vez, com as categorias
 * mescladas — sem duplicar as 20 já integradas ao Agente de Simulação
 * Social (`socialEngineeringTools.ts`); essas são cruzadas por
 * `socialToolId`. Quatro ferramentas do agente social que não aparecem
 * na página oficial de categorias (King Phisher, checkdmarc, Modlishka,
 * Zphisher) entram com `source: 'social-simulation'` p/ o catálogo
 * ficar completo sem duplicação.
 *
 * Catálogo é referência, não autorização: toda execução exige
 * autorização explícita do usuário/responsável, escopo/alvo/janela
 * definidos por ele e autorização no painel. Nunca coletar credencial
 * real. Bloqueadas continuam bloqueadas; laboratório sintético só com
 * contas/dispositivos sintéticos. Documento gerado da mesma fonte:
 * `docs/reference/kali-tools-catalog.md`.
 */

import type {
  SocialToolAuthorization,
  SocialToolExecution,
  SocialToolUseRequest,
} from './socialEngineeringTools.js';

export const KALI_OFFICIAL_CATEGORIES = [
  'Reconnaissance',
  'Resource Development',
  'Initial Access',
  'Execution',
  'Persistence',
  'Privilege Escalation',
  'Defense Evasion',
  'Credential Access',
  'Discovery',
  'Lateral Movement',
  'Collection',
  'Command and Control',
  'Exfiltration',
  'Impact',
  'Forensics',
  'Services and Other Tools',
] as const;

export type KaliOfficialCategory = (typeof KALI_OFFICIAL_CATEGORIES)[number];

export interface KaliTool {
  /** Nome como listado na página oficial de categorias do Kali. */
  name: string;
  /** Comando no Kali Linux. */
  command: string;
  /** Categorias oficiais do Kali em que a ferramenta aparece. */
  categories: KaliOfficialCategory[];
  /** Página oficial da ferramenta em kali.org/tools/. */
  officialUrl: string;
  /** Trava de execução no Império Pro (mesmas do agente social). */
  execution: SocialToolExecution;
  /** Cruzamento com as 20 do agente social, quando é a mesma ferramenta. */
  socialToolId?: string;
  source: 'kali-official-categories' | 'social-simulation';
  /** Uso permitido aqui nunca coleta credencial real. */
  collectsRealCredentials: false;
}

/** Comandos por categoria, transcritos da página oficial do Kali. */
const KALI_TOOLS_BY_CATEGORY: Record<KaliOfficialCategory, string> = {
  Reconnaissance:
    'metagoofil spiderfoot spiderfoot-cli email2phonenumber emailharvester instaloader linkedin2username photon sherlock tookie-osint amass autorecon dmitry legion naabu nmap zenmap rekono rustscan theHarvester unicornscan dnsmap dnsrecon dnsenum massdns dnstracer dnswalk dnsx assetfinder arjun dirb dirbuster dirsearch feroxbuster ffuf finalrecon findomain gobuster gospider katana lbd parsero recono recon-ng subfinder sublist3r urlcrazy uro waybackpy wfuzz whatweb wpprobe CAT gvm-start heartleech owasp-mantra-ff syft burpsuite caido caido-cli crlfuzz dalfox davtest joomscan nikto nuclei paros qsreplace skipfish sstimap subjack tinja uniscan-gui wapiti watobo wcvs webscarab wpscan zaproxy bettercap bluelog bluesnarfer btscanner blueranger fang spooftooph ubertooth-util kismet sparrow-wifi wash hackrf_info gnuradio-companion gqrx chirpw rfcat sdrangel gitxray maltego',
  'Resource Development':
    'code-oss donut phpggc sickle-pdk wixl pyinstaller olevba olefile afl-fuzz bed generic_chunked generic_listen_tcp generic_send_tcp generic_send_udp sfuzz msf-nasm_shell msfvenom msfpc shellnoob clang clang++ edb ollydbg gef gdb openocd cstool ghidra radare2 rizin cutter recstudio recstudio-cli apktool bytecode-viewer jadx-gui javasnoop jd-gui d2j-dex2jar pompem searchsploit sploitscan exploitdb-papers',
  'Initial Access':
    'dns-rebind gophish-start phishery setoolkit metasploit-framework padbuster sqlmap sqlninja sqlsus jsql commix jboss-linux jboss-win',
  Execution:
    'wmic wmis armitage metasploit-framework evilgrade beef-xss-start xsser xsstrike nishang powersploit',
  Persistence:
    'laudanum seclists webacoo webshells weevely backdoor-factory cymothoa',
  'Privilege Escalation':
    'lynis metasploit-framework peass linpeas winpeas unix-privesc-check bloodyad',
  'Defense Evasion':
    'crackmapexec evil-winrm evil-winrm-py impacket-scripts mimikatz netexec passing-the-hash rubeus smbmap xfreerdp sniffjoke ftest fragrouter macchanger outguess steghide stegosuite stegsnow donut exe2hex msfvenom shellter veil ccrypt',
  'Credential Access':
    'chntpw creddump7 mimikatz rubeus samdump2 hashid hash-identifier bopscrk cewl crunch maskgen pipal policygen rsmangler seclists statsgen twofi wordlists CAT crackmapexec crowbar hydra xhydra legba medusa ncrack netexec patator sqldict sucrack thc-pptp-bruter cmospwd crackle fcrackzip hashcat john johnny ophcrack ophcrack-cli rcrack rcracki_mt sipcrack truecrack trufflehog aircrack-ng airgeddon asleap bully cowpatty eapmd5pass fern-wifi-cracker freeradius pixiewps reaver wifi-honey wifiphisher wifite xspy svcrack enumiax mfcuk mfoc mfterm mifare-classic-format nfc-list nfc-mfclassic kerberoast responder',
  Discovery:
    'amass autorecon masscan naabu nmap zenmap rekono rustscan sctpscan unicornscan ike-scan sslscan sslyze tlssled snmp-check braa onesixtyone above arpspoof darkstat dnschef driftnet dsniff hexinject netsniff-ng wireshark scapy tcpdump tcpflow arp-scan arping arpwatch atk6-thcping6 fierce fping hping3 iputils-arping p0f apache-users smtp-user-enum crackmapexec enum4linux enum4linux-ng nbtscan netexec smbclient smbmap snaffler pspy pspy-binaries 0trace.sh ass cdp intrace netdiscover netmask sara yersinia firewalk tcpreplay wafw00f impacket-mssqlclient mdb-sql mysql oscanner sidguess sqlitebrowser tnscmd10g mxcheck swaks cge.pl cisco-ocs cisco-torch copy-router-config.pl merge-router-config.pl azurehound bloodhound-start bloodhound-python bloodhound-ce-python ldeep sharphound protos-sip rtpbreak rtpinsertsound rtpmixsound siparmyknife sipp sippts sipsak svcrash svmap svreport svwar voiphopper ohrwurm',
  'Lateral Movement':
    'crackmapexec evil-winrm evil-winrm-py impacket-scripts mimikatz netexec passing-the-hash rubeus smbmap xfreerdp impacket-smbexec impacket-psexec krbrelayx rdesktop',
  Collection:
    'httrack ettercap-pkexec evilginx2 fiked fluxion mitmproxy mitm6 ssldump sslsplit sslsniff wifipumpkin3 ferret-sidejack hamster-sidejack copy-router-config.pl merge-router-config.pl',
  'Command and Control':
    'cadaver crackmapexec evil-winrm impacket-scripts minicom netexec smbclient xfreerdp dbd ncat netcat penelope powercat sbd socat termineter chisel chisel-common-binaries dns2tcpc dns2tcpd dnscat iodine-client-start ligolo-agent ligolo-proxy ligolo-mp ligolo-mp-client ligolo-ng-common-binaries miredo proxychains4 proxytunnel ptunnel pwnat sshuttle sslh stunnel4 udptunnel vopono adaptixclient adaptixserver armitage havoc hoaxshell koadic metasploit-framework powershell-empire sliver-client sliver-server starkiller-start villain',
  Exfiltration: 'netcat impacket-smbserver goshs raven',
  Impact:
    'dhcpig goldeneye iaxflood inviteflood mdk3 rtpflood siege slowhttptest t50 thc-ssl-dos scapy',
  Forensics:
    'chainsaw dc3dd dcfldd grokevt-addlog grokevt-builddb grokevt-findlogs grokevt-parselog grokevt-ripdll detect-it-easy hexwalk missidentify pasco readpe readpst reglookup regripper rifiuti rifiuti2 undbx vinetto ext3grep ext4magic extundelete foremost magicrescue myrescue photorec recoverdm recoverjpeg safecopy scalpel scrounge-ntfs testdisk affcat dd_rescue ewfacquire guymager pdfid pdf-parser autopsy blkcalc blkcat blkls blkstat ffind fls fsstat hfind icat ifind ils img_cat img_stat istat jcat jls mactime mmcat mmls mmstat sigfind sorter srch_strings tsk_comparedir tsk_gettimes tsk_loaddb tsk_recover binwalk binwalk3 bulk_extractor chkrootkit galleta hashdeep rkhunter ssdeep unhide xplico-webui-start yara',
  'Services and Other Tools':
    'cherrytree dradis-start faraday-start maltego obsidian recordmydesktop redeye-start cutycapt eyewitness witnessme juice-shop-start dvwa-start beef-xss-start beef-xss-stop bloodhound-start bloodhound-stop defectdojo-start defectdojo-stop dradis-stop dvwa-stop faraday-stop gophish-start gophish-stop gvm-check-setup gvm-setup gvm-start gvm-stop juice-shop-stop portspoof-start portspoof-stop redeye-stop starkiller-start starkiller-stop thehive-start thehive-stop xplico-webui-start xplico-webui-stop arsenal-ng code-oss gemini-cli hexstrike_server kali-server-mcp metasploitmcp pwsh snapper-gui shell-gpt tailscale',
};

/** Já integradas ao agente social, fora da página oficial de categorias. */
const SOCIAL_SIMULATION_EXTRAS: Partial<Record<KaliOfficialCategory, string>> =
  {
    'Initial Access': 'king-phisher',
    Discovery: 'checkdmarc',
    Collection: 'modlishka',
    'Credential Access': 'zphisher',
  };

/** Página oficial quando o slug difere do comando. */
const OFFICIAL_SLUG_OVERRIDES: Record<string, string> = {
  CAT: 'cisco-auditing-tool',
  theHarvester: 'theharvester',
  'clang++': 'clang',
  '0trace.sh': '0trace',
  'cge.pl': 'cisco-global-exploiter',
  generic_chunked: 'sfuzz',
  generic_listen_tcp: 'sfuzz',
  generic_send_tcp: 'sfuzz',
  generic_send_udp: 'sfuzz',
  'copy-router-config.pl': 'cisco-torch',
  'merge-router-config.pl': 'cisco-torch',
  'msf-nasm_shell': 'metasploit-framework',
  msfvenom: 'metasploit-framework',
  msfpc: 'metasploit-framework',
  'impacket-scripts': 'impacket',
  'impacket-mssqlclient': 'impacket',
  'impacket-smbexec': 'impacket',
  'impacket-psexec': 'impacket',
  'impacket-smbserver': 'impacket',
  'bloodhound-python': 'bloodhound.py',
  affcat: 'afflib',
  'grokevt-addlog': 'grokevt',
  'grokevt-builddb': 'grokevt',
  'grokevt-findlogs': 'grokevt',
  'grokevt-parselog': 'grokevt',
  'grokevt-ripdll': 'grokevt',
};

/** Cruzamento comando Kali -> id no catálogo de simulação social. */
const SOCIAL_TOOL_ID_BY_COMMAND: Record<string, string> = {
  'gophish-start': 'gophish',
  'king-phisher': 'king-phisher',
  setoolkit: 'setoolkit',
  'beef-xss-start': 'beef-xss',
  theHarvester: 'theharvester',
  'recon-ng': 'recon-ng',
  spiderfoot: 'spiderfoot',
  maltego: 'maltego',
  amass: 'amass',
  dnsrecon: 'dnsrecon',
  fierce: 'fierce',
  sublist3r: 'sublist3r',
  swaks: 'swaks',
  checkdmarc: 'checkdmarc',
  evilginx2: 'evilginx2',
  modlishka: 'modlishka',
  wifiphisher: 'wifiphisher',
  bettercap: 'bettercap',
  zphisher: 'zphisher',
  responder: 'responder',
};

/** Captura de credencial real: catalogada p/ reconhecer e recusar. */
const BLOCKED_COMMANDS = new Set(['zphisher', 'responder']);

/** Só laboratório isolado, contas/dispositivos sintéticos. */
const LAB_SYNTHETIC_COMMANDS = new Set([
  'evilginx2',
  'modlishka',
  'wifiphisher',
  'bettercap',
  'beef-xss-start',
  'beef-xss-stop',
]);

function officialUrlFor(command: string): string {
  const slug =
    OFFICIAL_SLUG_OVERRIDES[command] ??
    command.toLowerCase().replace(/-(start|stop)$/, '');
  return `https://www.kali.org/tools/${slug}/`;
}

function executionFor(command: string): SocialToolExecution {
  if (BLOCKED_COMMANDS.has(command)) return 'blocked';
  if (LAB_SYNTHETIC_COMMANDS.has(command)) return 'lab-synthetic-only';
  return 'panel-authorization';
}

function buildCatalog(): KaliTool[] {
  const byCommand = new Map<string, KaliTool>();
  const add = (
    category: KaliOfficialCategory,
    commands: string,
    source: KaliTool['source'],
  ) => {
    for (const command of commands.split(' ')) {
      const existing = byCommand.get(command);
      if (existing) {
        if (!existing.categories.includes(category)) {
          existing.categories.push(category);
        }
        continue;
      }
      byCommand.set(command, {
        name: command,
        command,
        categories: [category],
        officialUrl: officialUrlFor(command),
        execution: executionFor(command),
        socialToolId: SOCIAL_TOOL_ID_BY_COMMAND[command],
        source,
        collectsRealCredentials: false,
      });
    }
  };
  for (const category of KALI_OFFICIAL_CATEGORIES) {
    add(category, KALI_TOOLS_BY_CATEGORY[category], 'kali-official-categories');
  }
  for (const category of KALI_OFFICIAL_CATEGORIES) {
    const extras = SOCIAL_SIMULATION_EXTRAS[category];
    if (extras) add(category, extras, 'social-simulation');
  }
  return [...byCommand.values()];
}

export const KALI_TOOLS_CATALOG: KaliTool[] = buildCatalog();

export function kaliToolsByCategory(
  category: KaliOfficialCategory,
): KaliTool[] {
  return KALI_TOOLS_CATALOG.filter((t) => t.categories.includes(category));
}

export function searchKaliTools(query: string): KaliTool[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  return KALI_TOOLS_CATALOG.filter(
    (t) =>
      t.command.toLowerCase().includes(needle) ||
      t.categories.some((c) => c.toLowerCase().includes(needle)),
  );
}

/**
 * Mesma trava dura do agente social, p/ o Kali inteiro: bloqueada
 * nunca roda; laboratório sintético exige laboratório de verdade;
 * todo o resto exige autorização explícita + escopo definido, e
 * executar/enviar sempre pede o usuário no painel.
 */
export function authorizeKaliToolUse(
  command: string,
  request: SocialToolUseRequest,
): SocialToolAuthorization {
  const found = KALI_TOOLS_CATALOG.find((t) => t.command === command);
  if (!found) {
    return {
      allowed: false,
      requiresUserApproval: true,
      reason: `Ferramenta ${command} fora do catálogo Kali.`,
    };
  }
  if (found.execution === 'blocked') {
    return {
      allowed: false,
      requiresUserApproval: true,
      reason: `${found.name} é bloqueada neste agente: captura de credencial real não é conscientização.`,
    };
  }
  if (!request.scopeDefined) {
    return {
      allowed: false,
      requiresUserApproval: true,
      reason:
        'Sem escopo/alvo/janela definidos pelo responsável, nenhuma ferramenta roda.',
    };
  }
  if (found.execution === 'lab-synthetic-only' && !request.syntheticLab) {
    return {
      allowed: false,
      requiresUserApproval: true,
      reason: `${found.name} só em laboratório isolado com contas sintéticas — nunca contra pessoas reais.`,
    };
  }
  if (!request.userAuthorized) {
    return {
      allowed: false,
      requiresUserApproval: true,
      reason: `Executar ${found.name} pede autorização explícita do usuário no painel.`,
    };
  }
  return {
    allowed: true,
    requiresUserApproval: true,
    reason:
      'Permitido somente dentro do escopo autorizado, sem coletar credencial real, com relatório.',
  };
}

/** Resumo do catálogo p/ prompt do agente (sem despejar 500+ linhas). */
export function kaliToolCatalogBriefing(): string {
  const perCategory = KALI_OFFICIAL_CATEGORIES.map(
    (c) => `${c}: ${kaliToolsByCategory(c).length}`,
  ).join('; ');
  return [
    `Catálogo completo do Kali Linux por categoria oficial (kali.org/tools): ${KALI_TOOLS_CATALOG.length} ferramentas em ${KALI_OFFICIAL_CATEGORIES.length} categorias — ${perCategory}.`,
    'Documento completo com comando, categoria e link oficial de cada ferramenta: docs/reference/kali-tools-catalog.md. Consulte o catálogo antes de propor ferramenta; não invente comando nem link.',
    'Regra: bloqueada nunca executa; laboratório sintético só com contas sintéticas; o resto só com autorização explícita + escopo definido e autorização de execução/envio no painel. Nunca colete credencial real.',
  ].join('\n');
}
