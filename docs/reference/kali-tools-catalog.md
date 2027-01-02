# Catálogo completo de ferramentas do Kali Linux

Fonte oficial consultada em 2027-01-02:
[Kali Tools — categorias](https://www.kali.org/tools/) e
[All Kali Tools](https://www.kali.org/tools/all-tools/). As categorias abaixo
são as categorias oficiais da página do Kali; cada ferramenta traz o comando no
Kali e o link da página oficial dela em `kali.org/tools/`.

**Total: 536 ferramentas em 16 categorias oficiais.** Ferramenta que aparece em
mais de uma categoria oficial é listada uma vez por categoria, sem duplicar no
catálogo do código (`packages/core/src/agents/kaliToolsCatalog.ts`), onde as
categorias são mescladas. Quatro ferramentas já integradas ao Agente de
Simulação Social e que não aparecem na página oficial de categorias (King
Phisher, checkdmarc, Modlishka e Zphisher) entram marcadas como
`social-simulation` para o catálogo ficar completo sem duplicar as 20 já
integradas.

## Travas de uso no Império Pro

- Catálogo é referência: listar não autoriza executar. Toda execução exige
  autorização explícita do usuário/responsável, escopo/alvo/janela definidos por
  ele e autorização no painel, igual aos conectores.
- Nunca coletar credencial real. Simulação social é defensiva e de
  conscientização, com métrica agregada de abertura/clique/denúncia.
- `blocked`: catalogada para reconhecer e recusar, nunca executar (Zphisher,
  Responder).
- `lab-synthetic-only`: só laboratório isolado com contas/dispositivos
  sintéticos, nunca contra pessoas reais (Evilginx, Modlishka, Wifiphisher,
  bettercap, BeEF).
- `panel-authorization`: preparar pode; executar/enviar sempre pede o usuário no
  painel.

## Reconnaissance (98)

| Ferramenta         | Comando              | Categorias oficiais                      | Trava               | Link oficial                                                |
| ------------------ | -------------------- | ---------------------------------------- | ------------------- | ----------------------------------------------------------- |
| metagoofil         | `metagoofil`         | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/metagoofil/)          |
| spiderfoot         | `spiderfoot`         | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/spiderfoot/)          |
| spiderfoot-cli     | `spiderfoot-cli`     | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/spiderfoot-cli/)      |
| email2phonenumber  | `email2phonenumber`  | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/email2phonenumber/)   |
| emailharvester     | `emailharvester`     | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/emailharvester/)      |
| instaloader        | `instaloader`        | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/instaloader/)         |
| linkedin2username  | `linkedin2username`  | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/linkedin2username/)   |
| photon             | `photon`             | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/photon/)              |
| sherlock           | `sherlock`           | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/sherlock/)            |
| tookie-osint       | `tookie-osint`       | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/tookie-osint/)        |
| amass              | `amass`              | Reconnaissance, Discovery                | panel-authorization | [kali.org](https://www.kali.org/tools/amass/)               |
| autorecon          | `autorecon`          | Reconnaissance, Discovery                | panel-authorization | [kali.org](https://www.kali.org/tools/autorecon/)           |
| dmitry             | `dmitry`             | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/dmitry/)              |
| legion             | `legion`             | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/legion/)              |
| naabu              | `naabu`              | Reconnaissance, Discovery                | panel-authorization | [kali.org](https://www.kali.org/tools/naabu/)               |
| nmap               | `nmap`               | Reconnaissance, Discovery                | panel-authorization | [kali.org](https://www.kali.org/tools/nmap/)                |
| zenmap             | `zenmap`             | Reconnaissance, Discovery                | panel-authorization | [kali.org](https://www.kali.org/tools/zenmap/)              |
| rekono             | `rekono`             | Reconnaissance, Discovery                | panel-authorization | [kali.org](https://www.kali.org/tools/rekono/)              |
| rustscan           | `rustscan`           | Reconnaissance, Discovery                | panel-authorization | [kali.org](https://www.kali.org/tools/rustscan/)            |
| theHarvester       | `theHarvester`       | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/theharvester/)        |
| unicornscan        | `unicornscan`        | Reconnaissance, Discovery                | panel-authorization | [kali.org](https://www.kali.org/tools/unicornscan/)         |
| dnsmap             | `dnsmap`             | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/dnsmap/)              |
| dnsrecon           | `dnsrecon`           | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/dnsrecon/)            |
| dnsenum            | `dnsenum`            | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/dnsenum/)             |
| massdns            | `massdns`            | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/massdns/)             |
| dnstracer          | `dnstracer`          | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/dnstracer/)           |
| dnswalk            | `dnswalk`            | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/dnswalk/)             |
| dnsx               | `dnsx`               | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/dnsx/)                |
| assetfinder        | `assetfinder`        | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/assetfinder/)         |
| arjun              | `arjun`              | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/arjun/)               |
| dirb               | `dirb`               | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/dirb/)                |
| dirbuster          | `dirbuster`          | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/dirbuster/)           |
| dirsearch          | `dirsearch`          | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/dirsearch/)           |
| feroxbuster        | `feroxbuster`        | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/feroxbuster/)         |
| ffuf               | `ffuf`               | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/ffuf/)                |
| finalrecon         | `finalrecon`         | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/finalrecon/)          |
| findomain          | `findomain`          | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/findomain/)           |
| gobuster           | `gobuster`           | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/gobuster/)            |
| gospider           | `gospider`           | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/gospider/)            |
| katana             | `katana`             | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/katana/)              |
| lbd                | `lbd`                | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/lbd/)                 |
| parsero            | `parsero`            | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/parsero/)             |
| recono             | `recono`             | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/recono/)              |
| recon-ng           | `recon-ng`           | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/recon-ng/)            |
| subfinder          | `subfinder`          | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/subfinder/)           |
| sublist3r          | `sublist3r`          | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/sublist3r/)           |
| urlcrazy           | `urlcrazy`           | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/urlcrazy/)            |
| uro                | `uro`                | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/uro/)                 |
| waybackpy          | `waybackpy`          | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/waybackpy/)           |
| wfuzz              | `wfuzz`              | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/wfuzz/)               |
| whatweb            | `whatweb`            | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/whatweb/)             |
| wpprobe            | `wpprobe`            | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/wpprobe/)             |
| CAT                | `CAT`                | Reconnaissance, Credential Access        | panel-authorization | [kali.org](https://www.kali.org/tools/cisco-auditing-tool/) |
| gvm-start          | `gvm-start`          | Reconnaissance, Services and Other Tools | panel-authorization | [kali.org](https://www.kali.org/tools/gvm/)                 |
| heartleech         | `heartleech`         | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/heartleech/)          |
| owasp-mantra-ff    | `owasp-mantra-ff`    | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/owasp-mantra-ff/)     |
| syft               | `syft`               | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/syft/)                |
| burpsuite          | `burpsuite`          | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/burpsuite/)           |
| caido              | `caido`              | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/caido/)               |
| caido-cli          | `caido-cli`          | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/caido-cli/)           |
| crlfuzz            | `crlfuzz`            | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/crlfuzz/)             |
| dalfox             | `dalfox`             | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/dalfox/)              |
| davtest            | `davtest`            | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/davtest/)             |
| joomscan           | `joomscan`           | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/joomscan/)            |
| nikto              | `nikto`              | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/nikto/)               |
| nuclei             | `nuclei`             | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/nuclei/)              |
| paros              | `paros`              | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/paros/)               |
| qsreplace          | `qsreplace`          | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/qsreplace/)           |
| skipfish           | `skipfish`           | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/skipfish/)            |
| sstimap            | `sstimap`            | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/sstimap/)             |
| subjack            | `subjack`            | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/subjack/)             |
| tinja              | `tinja`              | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/tinja/)               |
| uniscan-gui        | `uniscan-gui`        | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/uniscan-gui/)         |
| wapiti             | `wapiti`             | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/wapiti/)              |
| watobo             | `watobo`             | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/watobo/)              |
| wcvs               | `wcvs`               | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/wcvs/)                |
| webscarab          | `webscarab`          | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/webscarab/)           |
| wpscan             | `wpscan`             | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/wpscan/)              |
| zaproxy            | `zaproxy`            | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/zaproxy/)             |
| bettercap          | `bettercap`          | Reconnaissance                           | lab-synthetic-only  | [kali.org](https://www.kali.org/tools/bettercap/)           |
| bluelog            | `bluelog`            | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/bluelog/)             |
| bluesnarfer        | `bluesnarfer`        | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/bluesnarfer/)         |
| btscanner          | `btscanner`          | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/btscanner/)           |
| blueranger         | `blueranger`         | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/blueranger/)          |
| fang               | `fang`               | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/fang/)                |
| spooftooph         | `spooftooph`         | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/spooftooph/)          |
| ubertooth-util     | `ubertooth-util`     | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/ubertooth-util/)      |
| kismet             | `kismet`             | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/kismet/)              |
| sparrow-wifi       | `sparrow-wifi`       | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/sparrow-wifi/)        |
| wash               | `wash`               | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/wash/)                |
| hackrf_info        | `hackrf_info`        | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/hackrf_info/)         |
| gnuradio-companion | `gnuradio-companion` | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/gnuradio-companion/)  |
| gqrx               | `gqrx`               | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/gqrx/)                |
| chirpw             | `chirpw`             | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/chirpw/)              |
| rfcat              | `rfcat`              | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/rfcat/)               |
| sdrangel           | `sdrangel`           | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/sdrangel/)            |
| gitxray            | `gitxray`            | Reconnaissance                           | panel-authorization | [kali.org](https://www.kali.org/tools/gitxray/)             |
| maltego            | `maltego`            | Reconnaissance, Services and Other Tools | panel-authorization | [kali.org](https://www.kali.org/tools/maltego/)             |

## Resource Development (43)

| Ferramenta         | Comando              | Categorias oficiais                            | Trava               | Link oficial                                                 |
| ------------------ | -------------------- | ---------------------------------------------- | ------------------- | ------------------------------------------------------------ |
| code-oss           | `code-oss`           | Resource Development, Services and Other Tools | panel-authorization | [kali.org](https://www.kali.org/tools/code-oss/)             |
| donut              | `donut`              | Resource Development, Defense Evasion          | panel-authorization | [kali.org](https://www.kali.org/tools/donut/)                |
| phpggc             | `phpggc`             | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/phpggc/)               |
| sickle-pdk         | `sickle-pdk`         | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/sickle-pdk/)           |
| wixl               | `wixl`               | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/wixl/)                 |
| pyinstaller        | `pyinstaller`        | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/pyinstaller/)          |
| olevba             | `olevba`             | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/olevba/)               |
| olefile            | `olefile`            | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/olefile/)              |
| afl-fuzz           | `afl-fuzz`           | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/afl-fuzz/)             |
| bed                | `bed`                | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/bed/)                  |
| generic_chunked    | `generic_chunked`    | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/sfuzz/)                |
| generic_listen_tcp | `generic_listen_tcp` | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/sfuzz/)                |
| generic_send_tcp   | `generic_send_tcp`   | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/sfuzz/)                |
| generic_send_udp   | `generic_send_udp`   | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/sfuzz/)                |
| sfuzz              | `sfuzz`              | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/sfuzz/)                |
| msf-nasm_shell     | `msf-nasm_shell`     | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/metasploit-framework/) |
| msfvenom           | `msfvenom`           | Resource Development, Defense Evasion          | panel-authorization | [kali.org](https://www.kali.org/tools/metasploit-framework/) |
| msfpc              | `msfpc`              | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/metasploit-framework/) |
| shellnoob          | `shellnoob`          | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/shellnoob/)            |
| clang              | `clang`              | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/clang/)                |
| clang++            | `clang++`            | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/clang/)                |
| edb                | `edb`                | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/edb/)                  |
| ollydbg            | `ollydbg`            | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/ollydbg/)              |
| gef                | `gef`                | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/gef/)                  |
| gdb                | `gdb`                | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/gdb/)                  |
| openocd            | `openocd`            | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/openocd/)              |
| cstool             | `cstool`             | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/cstool/)               |
| ghidra             | `ghidra`             | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/ghidra/)               |
| radare2            | `radare2`            | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/radare2/)              |
| rizin              | `rizin`              | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/rizin/)                |
| cutter             | `cutter`             | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/cutter/)               |
| recstudio          | `recstudio`          | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/recstudio/)            |
| recstudio-cli      | `recstudio-cli`      | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/recstudio-cli/)        |
| apktool            | `apktool`            | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/apktool/)              |
| bytecode-viewer    | `bytecode-viewer`    | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/bytecode-viewer/)      |
| jadx-gui           | `jadx-gui`           | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/jadx-gui/)             |
| javasnoop          | `javasnoop`          | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/javasnoop/)            |
| jd-gui             | `jd-gui`             | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/jd-gui/)               |
| d2j-dex2jar        | `d2j-dex2jar`        | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/d2j-dex2jar/)          |
| pompem             | `pompem`             | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/pompem/)               |
| searchsploit       | `searchsploit`       | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/searchsploit/)         |
| sploitscan         | `sploitscan`         | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/sploitscan/)           |
| exploitdb-papers   | `exploitdb-papers`   | Resource Development                           | panel-authorization | [kali.org](https://www.kali.org/tools/exploitdb-papers/)     |

## Initial Access (14)

| Ferramenta           | Comando                | Categorias oficiais                                                  | Trava               | Link oficial                                                 |
| -------------------- | ---------------------- | -------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------ |
| dns-rebind           | `dns-rebind`           | Initial Access                                                       | panel-authorization | [kali.org](https://www.kali.org/tools/dns-rebind/)           |
| gophish-start        | `gophish-start`        | Initial Access, Services and Other Tools                             | panel-authorization | [kali.org](https://www.kali.org/tools/gophish/)              |
| phishery             | `phishery`             | Initial Access                                                       | panel-authorization | [kali.org](https://www.kali.org/tools/phishery/)             |
| setoolkit            | `setoolkit`            | Initial Access                                                       | panel-authorization | [kali.org](https://www.kali.org/tools/setoolkit/)            |
| metasploit-framework | `metasploit-framework` | Initial Access, Execution, Privilege Escalation, Command and Control | panel-authorization | [kali.org](https://www.kali.org/tools/metasploit-framework/) |
| padbuster            | `padbuster`            | Initial Access                                                       | panel-authorization | [kali.org](https://www.kali.org/tools/padbuster/)            |
| sqlmap               | `sqlmap`               | Initial Access                                                       | panel-authorization | [kali.org](https://www.kali.org/tools/sqlmap/)               |
| sqlninja             | `sqlninja`             | Initial Access                                                       | panel-authorization | [kali.org](https://www.kali.org/tools/sqlninja/)             |
| sqlsus               | `sqlsus`               | Initial Access                                                       | panel-authorization | [kali.org](https://www.kali.org/tools/sqlsus/)               |
| jsql                 | `jsql`                 | Initial Access                                                       | panel-authorization | [kali.org](https://www.kali.org/tools/jsql/)                 |
| commix               | `commix`               | Initial Access                                                       | panel-authorization | [kali.org](https://www.kali.org/tools/commix/)               |
| jboss-linux          | `jboss-linux`          | Initial Access                                                       | panel-authorization | [kali.org](https://www.kali.org/tools/jboss-linux/)          |
| jboss-win            | `jboss-win`            | Initial Access                                                       | panel-authorization | [kali.org](https://www.kali.org/tools/jboss-win/)            |
| king-phisher         | `king-phisher`         | Initial Access                                                       | panel-authorization | [kali.org](https://www.kali.org/tools/king-phisher/)         |

## Execution (10)

| Ferramenta           | Comando                | Categorias oficiais                                                  | Trava               | Link oficial                                                 |
| -------------------- | ---------------------- | -------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------ |
| metasploit-framework | `metasploit-framework` | Initial Access, Execution, Privilege Escalation, Command and Control | panel-authorization | [kali.org](https://www.kali.org/tools/metasploit-framework/) |
| wmic                 | `wmic`                 | Execution                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/wmic/)                 |
| wmis                 | `wmis`                 | Execution                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/wmis/)                 |
| armitage             | `armitage`             | Execution, Command and Control                                       | panel-authorization | [kali.org](https://www.kali.org/tools/armitage/)             |
| evilgrade            | `evilgrade`            | Execution                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/evilgrade/)            |
| beef-xss-start       | `beef-xss-start`       | Execution, Services and Other Tools                                  | lab-synthetic-only  | [kali.org](https://www.kali.org/tools/beef-xss/)             |
| xsser                | `xsser`                | Execution                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/xsser/)                |
| xsstrike             | `xsstrike`             | Execution                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/xsstrike/)             |
| nishang              | `nishang`              | Execution                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/nishang/)              |
| powersploit          | `powersploit`          | Execution                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/powersploit/)          |

## Persistence (7)

| Ferramenta       | Comando            | Categorias oficiais            | Trava               | Link oficial                                             |
| ---------------- | ------------------ | ------------------------------ | ------------------- | -------------------------------------------------------- |
| laudanum         | `laudanum`         | Persistence                    | panel-authorization | [kali.org](https://www.kali.org/tools/laudanum/)         |
| seclists         | `seclists`         | Persistence, Credential Access | panel-authorization | [kali.org](https://www.kali.org/tools/seclists/)         |
| webacoo          | `webacoo`          | Persistence                    | panel-authorization | [kali.org](https://www.kali.org/tools/webacoo/)          |
| webshells        | `webshells`        | Persistence                    | panel-authorization | [kali.org](https://www.kali.org/tools/webshells/)        |
| weevely          | `weevely`          | Persistence                    | panel-authorization | [kali.org](https://www.kali.org/tools/weevely/)          |
| backdoor-factory | `backdoor-factory` | Persistence                    | panel-authorization | [kali.org](https://www.kali.org/tools/backdoor-factory/) |
| cymothoa         | `cymothoa`         | Persistence                    | panel-authorization | [kali.org](https://www.kali.org/tools/cymothoa/)         |

## Privilege Escalation (7)

| Ferramenta           | Comando                | Categorias oficiais                                                  | Trava               | Link oficial                                                 |
| -------------------- | ---------------------- | -------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------ |
| metasploit-framework | `metasploit-framework` | Initial Access, Execution, Privilege Escalation, Command and Control | panel-authorization | [kali.org](https://www.kali.org/tools/metasploit-framework/) |
| lynis                | `lynis`                | Privilege Escalation                                                 | panel-authorization | [kali.org](https://www.kali.org/tools/lynis/)                |
| peass                | `peass`                | Privilege Escalation                                                 | panel-authorization | [kali.org](https://www.kali.org/tools/peass/)                |
| linpeas              | `linpeas`              | Privilege Escalation                                                 | panel-authorization | [kali.org](https://www.kali.org/tools/linpeas/)              |
| winpeas              | `winpeas`              | Privilege Escalation                                                 | panel-authorization | [kali.org](https://www.kali.org/tools/winpeas/)              |
| unix-privesc-check   | `unix-privesc-check`   | Privilege Escalation                                                 | panel-authorization | [kali.org](https://www.kali.org/tools/unix-privesc-check/)   |
| bloodyad             | `bloodyad`             | Privilege Escalation                                                 | panel-authorization | [kali.org](https://www.kali.org/tools/bloodyad/)             |

## Defense Evasion (24)

| Ferramenta       | Comando            | Categorias oficiais                                                                  | Trava               | Link oficial                                                 |
| ---------------- | ------------------ | ------------------------------------------------------------------------------------ | ------------------- | ------------------------------------------------------------ |
| donut            | `donut`            | Resource Development, Defense Evasion                                                | panel-authorization | [kali.org](https://www.kali.org/tools/donut/)                |
| msfvenom         | `msfvenom`         | Resource Development, Defense Evasion                                                | panel-authorization | [kali.org](https://www.kali.org/tools/metasploit-framework/) |
| crackmapexec     | `crackmapexec`     | Defense Evasion, Credential Access, Discovery, Lateral Movement, Command and Control | panel-authorization | [kali.org](https://www.kali.org/tools/crackmapexec/)         |
| evil-winrm       | `evil-winrm`       | Defense Evasion, Lateral Movement, Command and Control                               | panel-authorization | [kali.org](https://www.kali.org/tools/evil-winrm/)           |
| evil-winrm-py    | `evil-winrm-py`    | Defense Evasion, Lateral Movement                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/evil-winrm-py/)        |
| impacket-scripts | `impacket-scripts` | Defense Evasion, Lateral Movement, Command and Control                               | panel-authorization | [kali.org](https://www.kali.org/tools/impacket/)             |
| mimikatz         | `mimikatz`         | Defense Evasion, Credential Access, Lateral Movement                                 | panel-authorization | [kali.org](https://www.kali.org/tools/mimikatz/)             |
| netexec          | `netexec`          | Defense Evasion, Credential Access, Discovery, Lateral Movement, Command and Control | panel-authorization | [kali.org](https://www.kali.org/tools/netexec/)              |
| passing-the-hash | `passing-the-hash` | Defense Evasion, Lateral Movement                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/passing-the-hash/)     |
| rubeus           | `rubeus`           | Defense Evasion, Credential Access, Lateral Movement                                 | panel-authorization | [kali.org](https://www.kali.org/tools/rubeus/)               |
| smbmap           | `smbmap`           | Defense Evasion, Discovery, Lateral Movement                                         | panel-authorization | [kali.org](https://www.kali.org/tools/smbmap/)               |
| xfreerdp         | `xfreerdp`         | Defense Evasion, Lateral Movement, Command and Control                               | panel-authorization | [kali.org](https://www.kali.org/tools/xfreerdp/)             |
| sniffjoke        | `sniffjoke`        | Defense Evasion                                                                      | panel-authorization | [kali.org](https://www.kali.org/tools/sniffjoke/)            |
| ftest            | `ftest`            | Defense Evasion                                                                      | panel-authorization | [kali.org](https://www.kali.org/tools/ftest/)                |
| fragrouter       | `fragrouter`       | Defense Evasion                                                                      | panel-authorization | [kali.org](https://www.kali.org/tools/fragrouter/)           |
| macchanger       | `macchanger`       | Defense Evasion                                                                      | panel-authorization | [kali.org](https://www.kali.org/tools/macchanger/)           |
| outguess         | `outguess`         | Defense Evasion                                                                      | panel-authorization | [kali.org](https://www.kali.org/tools/outguess/)             |
| steghide         | `steghide`         | Defense Evasion                                                                      | panel-authorization | [kali.org](https://www.kali.org/tools/steghide/)             |
| stegosuite       | `stegosuite`       | Defense Evasion                                                                      | panel-authorization | [kali.org](https://www.kali.org/tools/stegosuite/)           |
| stegsnow         | `stegsnow`         | Defense Evasion                                                                      | panel-authorization | [kali.org](https://www.kali.org/tools/stegsnow/)             |
| exe2hex          | `exe2hex`          | Defense Evasion                                                                      | panel-authorization | [kali.org](https://www.kali.org/tools/exe2hex/)              |
| shellter         | `shellter`         | Defense Evasion                                                                      | panel-authorization | [kali.org](https://www.kali.org/tools/shellter/)             |
| veil             | `veil`             | Defense Evasion                                                                      | panel-authorization | [kali.org](https://www.kali.org/tools/veil/)                 |
| ccrypt           | `ccrypt`           | Defense Evasion                                                                      | panel-authorization | [kali.org](https://www.kali.org/tools/ccrypt/)               |

## Credential Access (69)

| Ferramenta            | Comando                 | Categorias oficiais                                                                  | Trava               | Link oficial                                                  |
| --------------------- | ----------------------- | ------------------------------------------------------------------------------------ | ------------------- | ------------------------------------------------------------- |
| CAT                   | `CAT`                   | Reconnaissance, Credential Access                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/cisco-auditing-tool/)   |
| seclists              | `seclists`              | Persistence, Credential Access                                                       | panel-authorization | [kali.org](https://www.kali.org/tools/seclists/)              |
| crackmapexec          | `crackmapexec`          | Defense Evasion, Credential Access, Discovery, Lateral Movement, Command and Control | panel-authorization | [kali.org](https://www.kali.org/tools/crackmapexec/)          |
| mimikatz              | `mimikatz`              | Defense Evasion, Credential Access, Lateral Movement                                 | panel-authorization | [kali.org](https://www.kali.org/tools/mimikatz/)              |
| netexec               | `netexec`               | Defense Evasion, Credential Access, Discovery, Lateral Movement, Command and Control | panel-authorization | [kali.org](https://www.kali.org/tools/netexec/)               |
| rubeus                | `rubeus`                | Defense Evasion, Credential Access, Lateral Movement                                 | panel-authorization | [kali.org](https://www.kali.org/tools/rubeus/)                |
| chntpw                | `chntpw`                | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/chntpw/)                |
| creddump7             | `creddump7`             | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/creddump7/)             |
| samdump2              | `samdump2`              | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/samdump2/)              |
| hashid                | `hashid`                | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/hashid/)                |
| hash-identifier       | `hash-identifier`       | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/hash-identifier/)       |
| bopscrk               | `bopscrk`               | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/bopscrk/)               |
| cewl                  | `cewl`                  | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/cewl/)                  |
| crunch                | `crunch`                | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/crunch/)                |
| maskgen               | `maskgen`               | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/maskgen/)               |
| pipal                 | `pipal`                 | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/pipal/)                 |
| policygen             | `policygen`             | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/policygen/)             |
| rsmangler             | `rsmangler`             | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/rsmangler/)             |
| statsgen              | `statsgen`              | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/statsgen/)              |
| twofi                 | `twofi`                 | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/twofi/)                 |
| wordlists             | `wordlists`             | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/wordlists/)             |
| crowbar               | `crowbar`               | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/crowbar/)               |
| hydra                 | `hydra`                 | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/hydra/)                 |
| xhydra                | `xhydra`                | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/xhydra/)                |
| legba                 | `legba`                 | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/legba/)                 |
| medusa                | `medusa`                | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/medusa/)                |
| ncrack                | `ncrack`                | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/ncrack/)                |
| patator               | `patator`               | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/patator/)               |
| sqldict               | `sqldict`               | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/sqldict/)               |
| sucrack               | `sucrack`               | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/sucrack/)               |
| thc-pptp-bruter       | `thc-pptp-bruter`       | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/thc-pptp-bruter/)       |
| cmospwd               | `cmospwd`               | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/cmospwd/)               |
| crackle               | `crackle`               | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/crackle/)               |
| fcrackzip             | `fcrackzip`             | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/fcrackzip/)             |
| hashcat               | `hashcat`               | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/hashcat/)               |
| john                  | `john`                  | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/john/)                  |
| johnny                | `johnny`                | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/johnny/)                |
| ophcrack              | `ophcrack`              | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/ophcrack/)              |
| ophcrack-cli          | `ophcrack-cli`          | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/ophcrack-cli/)          |
| rcrack                | `rcrack`                | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/rcrack/)                |
| rcracki_mt            | `rcracki_mt`            | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/rcracki_mt/)            |
| sipcrack              | `sipcrack`              | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/sipcrack/)              |
| truecrack             | `truecrack`             | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/truecrack/)             |
| trufflehog            | `trufflehog`            | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/trufflehog/)            |
| aircrack-ng           | `aircrack-ng`           | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/aircrack-ng/)           |
| airgeddon             | `airgeddon`             | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/airgeddon/)             |
| asleap                | `asleap`                | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/asleap/)                |
| bully                 | `bully`                 | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/bully/)                 |
| cowpatty              | `cowpatty`              | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/cowpatty/)              |
| eapmd5pass            | `eapmd5pass`            | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/eapmd5pass/)            |
| fern-wifi-cracker     | `fern-wifi-cracker`     | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/fern-wifi-cracker/)     |
| freeradius            | `freeradius`            | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/freeradius/)            |
| pixiewps              | `pixiewps`              | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/pixiewps/)              |
| reaver                | `reaver`                | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/reaver/)                |
| wifi-honey            | `wifi-honey`            | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/wifi-honey/)            |
| wifiphisher           | `wifiphisher`           | Credential Access                                                                    | lab-synthetic-only  | [kali.org](https://www.kali.org/tools/wifiphisher/)           |
| wifite                | `wifite`                | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/wifite/)                |
| xspy                  | `xspy`                  | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/xspy/)                  |
| svcrack               | `svcrack`               | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/svcrack/)               |
| enumiax               | `enumiax`               | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/enumiax/)               |
| mfcuk                 | `mfcuk`                 | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/mfcuk/)                 |
| mfoc                  | `mfoc`                  | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/mfoc/)                  |
| mfterm                | `mfterm`                | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/mfterm/)                |
| mifare-classic-format | `mifare-classic-format` | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/mifare-classic-format/) |
| nfc-list              | `nfc-list`              | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/nfc-list/)              |
| nfc-mfclassic         | `nfc-mfclassic`         | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/nfc-mfclassic/)         |
| kerberoast            | `kerberoast`            | Credential Access                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/kerberoast/)            |
| responder             | `responder`             | Credential Access                                                                    | blocked             | [kali.org](https://www.kali.org/tools/responder/)             |
| zphisher              | `zphisher`              | Credential Access                                                                    | blocked             | [kali.org](https://www.kali.org/tools/zphisher/)              |

## Discovery (96)

| Ferramenta             | Comando                  | Categorias oficiais                                                                  | Trava               | Link oficial                                                   |
| ---------------------- | ------------------------ | ------------------------------------------------------------------------------------ | ------------------- | -------------------------------------------------------------- |
| amass                  | `amass`                  | Reconnaissance, Discovery                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/amass/)                  |
| autorecon              | `autorecon`              | Reconnaissance, Discovery                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/autorecon/)              |
| naabu                  | `naabu`                  | Reconnaissance, Discovery                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/naabu/)                  |
| nmap                   | `nmap`                   | Reconnaissance, Discovery                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/nmap/)                   |
| zenmap                 | `zenmap`                 | Reconnaissance, Discovery                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/zenmap/)                 |
| rekono                 | `rekono`                 | Reconnaissance, Discovery                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/rekono/)                 |
| rustscan               | `rustscan`               | Reconnaissance, Discovery                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/rustscan/)               |
| unicornscan            | `unicornscan`            | Reconnaissance, Discovery                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/unicornscan/)            |
| crackmapexec           | `crackmapexec`           | Defense Evasion, Credential Access, Discovery, Lateral Movement, Command and Control | panel-authorization | [kali.org](https://www.kali.org/tools/crackmapexec/)           |
| netexec                | `netexec`                | Defense Evasion, Credential Access, Discovery, Lateral Movement, Command and Control | panel-authorization | [kali.org](https://www.kali.org/tools/netexec/)                |
| smbmap                 | `smbmap`                 | Defense Evasion, Discovery, Lateral Movement                                         | panel-authorization | [kali.org](https://www.kali.org/tools/smbmap/)                 |
| masscan                | `masscan`                | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/masscan/)                |
| sctpscan               | `sctpscan`               | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/sctpscan/)               |
| ike-scan               | `ike-scan`               | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/ike-scan/)               |
| sslscan                | `sslscan`                | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/sslscan/)                |
| sslyze                 | `sslyze`                 | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/sslyze/)                 |
| tlssled                | `tlssled`                | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/tlssled/)                |
| snmp-check             | `snmp-check`             | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/snmp-check/)             |
| braa                   | `braa`                   | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/braa/)                   |
| onesixtyone            | `onesixtyone`            | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/onesixtyone/)            |
| above                  | `above`                  | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/above/)                  |
| arpspoof               | `arpspoof`               | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/arpspoof/)               |
| darkstat               | `darkstat`               | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/darkstat/)               |
| dnschef                | `dnschef`                | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/dnschef/)                |
| driftnet               | `driftnet`               | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/driftnet/)               |
| dsniff                 | `dsniff`                 | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/dsniff/)                 |
| hexinject              | `hexinject`              | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/hexinject/)              |
| netsniff-ng            | `netsniff-ng`            | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/netsniff-ng/)            |
| wireshark              | `wireshark`              | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/wireshark/)              |
| scapy                  | `scapy`                  | Discovery, Impact                                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/scapy/)                  |
| tcpdump                | `tcpdump`                | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/tcpdump/)                |
| tcpflow                | `tcpflow`                | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/tcpflow/)                |
| arp-scan               | `arp-scan`               | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/arp-scan/)               |
| arping                 | `arping`                 | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/arping/)                 |
| arpwatch               | `arpwatch`               | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/arpwatch/)               |
| atk6-thcping6          | `atk6-thcping6`          | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/atk6-thcping6/)          |
| fierce                 | `fierce`                 | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/fierce/)                 |
| fping                  | `fping`                  | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/fping/)                  |
| hping3                 | `hping3`                 | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/hping3/)                 |
| iputils-arping         | `iputils-arping`         | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/iputils-arping/)         |
| p0f                    | `p0f`                    | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/p0f/)                    |
| apache-users           | `apache-users`           | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/apache-users/)           |
| smtp-user-enum         | `smtp-user-enum`         | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/smtp-user-enum/)         |
| enum4linux             | `enum4linux`             | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/enum4linux/)             |
| enum4linux-ng          | `enum4linux-ng`          | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/enum4linux-ng/)          |
| nbtscan                | `nbtscan`                | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/nbtscan/)                |
| smbclient              | `smbclient`              | Discovery, Command and Control                                                       | panel-authorization | [kali.org](https://www.kali.org/tools/smbclient/)              |
| snaffler               | `snaffler`               | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/snaffler/)               |
| pspy                   | `pspy`                   | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/pspy/)                   |
| pspy-binaries          | `pspy-binaries`          | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/pspy-binaries/)          |
| 0trace.sh              | `0trace.sh`              | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/0trace/)                 |
| ass                    | `ass`                    | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/ass/)                    |
| cdp                    | `cdp`                    | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/cdp/)                    |
| intrace                | `intrace`                | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/intrace/)                |
| netdiscover            | `netdiscover`            | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/netdiscover/)            |
| netmask                | `netmask`                | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/netmask/)                |
| sara                   | `sara`                   | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/sara/)                   |
| yersinia               | `yersinia`               | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/yersinia/)               |
| firewalk               | `firewalk`               | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/firewalk/)               |
| tcpreplay              | `tcpreplay`              | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/tcpreplay/)              |
| wafw00f                | `wafw00f`                | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/wafw00f/)                |
| impacket-mssqlclient   | `impacket-mssqlclient`   | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/impacket/)               |
| mdb-sql                | `mdb-sql`                | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/mdb-sql/)                |
| mysql                  | `mysql`                  | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/mysql/)                  |
| oscanner               | `oscanner`               | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/oscanner/)               |
| sidguess               | `sidguess`               | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/sidguess/)               |
| sqlitebrowser          | `sqlitebrowser`          | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/sqlitebrowser/)          |
| tnscmd10g              | `tnscmd10g`              | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/tnscmd10g/)              |
| mxcheck                | `mxcheck`                | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/mxcheck/)                |
| swaks                  | `swaks`                  | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/swaks/)                  |
| cge.pl                 | `cge.pl`                 | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/cisco-global-exploiter/) |
| cisco-ocs              | `cisco-ocs`              | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/cisco-ocs/)              |
| cisco-torch            | `cisco-torch`            | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/cisco-torch/)            |
| copy-router-config.pl  | `copy-router-config.pl`  | Discovery, Collection                                                                | panel-authorization | [kali.org](https://www.kali.org/tools/cisco-torch/)            |
| merge-router-config.pl | `merge-router-config.pl` | Discovery, Collection                                                                | panel-authorization | [kali.org](https://www.kali.org/tools/cisco-torch/)            |
| azurehound             | `azurehound`             | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/azurehound/)             |
| bloodhound-start       | `bloodhound-start`       | Discovery, Services and Other Tools                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/bloodhound/)             |
| bloodhound-python      | `bloodhound-python`      | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/bloodhound.py/)          |
| bloodhound-ce-python   | `bloodhound-ce-python`   | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/bloodhound-ce-python/)   |
| ldeep                  | `ldeep`                  | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/ldeep/)                  |
| sharphound             | `sharphound`             | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/sharphound/)             |
| protos-sip             | `protos-sip`             | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/protos-sip/)             |
| rtpbreak               | `rtpbreak`               | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/rtpbreak/)               |
| rtpinsertsound         | `rtpinsertsound`         | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/rtpinsertsound/)         |
| rtpmixsound            | `rtpmixsound`            | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/rtpmixsound/)            |
| siparmyknife           | `siparmyknife`           | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/siparmyknife/)           |
| sipp                   | `sipp`                   | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/sipp/)                   |
| sippts                 | `sippts`                 | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/sippts/)                 |
| sipsak                 | `sipsak`                 | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/sipsak/)                 |
| svcrash                | `svcrash`                | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/svcrash/)                |
| svmap                  | `svmap`                  | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/svmap/)                  |
| svreport               | `svreport`               | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/svreport/)               |
| svwar                  | `svwar`                  | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/svwar/)                  |
| voiphopper             | `voiphopper`             | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/voiphopper/)             |
| ohrwurm                | `ohrwurm`                | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/ohrwurm/)                |
| checkdmarc             | `checkdmarc`             | Discovery                                                                            | panel-authorization | [kali.org](https://www.kali.org/tools/checkdmarc/)             |

## Lateral Movement (14)

| Ferramenta       | Comando            | Categorias oficiais                                                                  | Trava               | Link oficial                                             |
| ---------------- | ------------------ | ------------------------------------------------------------------------------------ | ------------------- | -------------------------------------------------------- |
| crackmapexec     | `crackmapexec`     | Defense Evasion, Credential Access, Discovery, Lateral Movement, Command and Control | panel-authorization | [kali.org](https://www.kali.org/tools/crackmapexec/)     |
| evil-winrm       | `evil-winrm`       | Defense Evasion, Lateral Movement, Command and Control                               | panel-authorization | [kali.org](https://www.kali.org/tools/evil-winrm/)       |
| evil-winrm-py    | `evil-winrm-py`    | Defense Evasion, Lateral Movement                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/evil-winrm-py/)    |
| impacket-scripts | `impacket-scripts` | Defense Evasion, Lateral Movement, Command and Control                               | panel-authorization | [kali.org](https://www.kali.org/tools/impacket/)         |
| mimikatz         | `mimikatz`         | Defense Evasion, Credential Access, Lateral Movement                                 | panel-authorization | [kali.org](https://www.kali.org/tools/mimikatz/)         |
| netexec          | `netexec`          | Defense Evasion, Credential Access, Discovery, Lateral Movement, Command and Control | panel-authorization | [kali.org](https://www.kali.org/tools/netexec/)          |
| passing-the-hash | `passing-the-hash` | Defense Evasion, Lateral Movement                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/passing-the-hash/) |
| rubeus           | `rubeus`           | Defense Evasion, Credential Access, Lateral Movement                                 | panel-authorization | [kali.org](https://www.kali.org/tools/rubeus/)           |
| smbmap           | `smbmap`           | Defense Evasion, Discovery, Lateral Movement                                         | panel-authorization | [kali.org](https://www.kali.org/tools/smbmap/)           |
| xfreerdp         | `xfreerdp`         | Defense Evasion, Lateral Movement, Command and Control                               | panel-authorization | [kali.org](https://www.kali.org/tools/xfreerdp/)         |
| impacket-smbexec | `impacket-smbexec` | Lateral Movement                                                                     | panel-authorization | [kali.org](https://www.kali.org/tools/impacket/)         |
| impacket-psexec  | `impacket-psexec`  | Lateral Movement                                                                     | panel-authorization | [kali.org](https://www.kali.org/tools/impacket/)         |
| krbrelayx        | `krbrelayx`        | Lateral Movement                                                                     | panel-authorization | [kali.org](https://www.kali.org/tools/krbrelayx/)        |
| rdesktop         | `rdesktop`         | Lateral Movement                                                                     | panel-authorization | [kali.org](https://www.kali.org/tools/rdesktop/)         |

## Collection (16)

| Ferramenta             | Comando                  | Categorias oficiais   | Trava               | Link oficial                                             |
| ---------------------- | ------------------------ | --------------------- | ------------------- | -------------------------------------------------------- |
| copy-router-config.pl  | `copy-router-config.pl`  | Discovery, Collection | panel-authorization | [kali.org](https://www.kali.org/tools/cisco-torch/)      |
| merge-router-config.pl | `merge-router-config.pl` | Discovery, Collection | panel-authorization | [kali.org](https://www.kali.org/tools/cisco-torch/)      |
| httrack                | `httrack`                | Collection            | panel-authorization | [kali.org](https://www.kali.org/tools/httrack/)          |
| ettercap-pkexec        | `ettercap-pkexec`        | Collection            | panel-authorization | [kali.org](https://www.kali.org/tools/ettercap-pkexec/)  |
| evilginx2              | `evilginx2`              | Collection            | lab-synthetic-only  | [kali.org](https://www.kali.org/tools/evilginx2/)        |
| fiked                  | `fiked`                  | Collection            | panel-authorization | [kali.org](https://www.kali.org/tools/fiked/)            |
| fluxion                | `fluxion`                | Collection            | panel-authorization | [kali.org](https://www.kali.org/tools/fluxion/)          |
| mitmproxy              | `mitmproxy`              | Collection            | panel-authorization | [kali.org](https://www.kali.org/tools/mitmproxy/)        |
| mitm6                  | `mitm6`                  | Collection            | panel-authorization | [kali.org](https://www.kali.org/tools/mitm6/)            |
| ssldump                | `ssldump`                | Collection            | panel-authorization | [kali.org](https://www.kali.org/tools/ssldump/)          |
| sslsplit               | `sslsplit`               | Collection            | panel-authorization | [kali.org](https://www.kali.org/tools/sslsplit/)         |
| sslsniff               | `sslsniff`               | Collection            | panel-authorization | [kali.org](https://www.kali.org/tools/sslsniff/)         |
| wifipumpkin3           | `wifipumpkin3`           | Collection            | panel-authorization | [kali.org](https://www.kali.org/tools/wifipumpkin3/)     |
| ferret-sidejack        | `ferret-sidejack`        | Collection            | panel-authorization | [kali.org](https://www.kali.org/tools/ferret-sidejack/)  |
| hamster-sidejack       | `hamster-sidejack`       | Collection            | panel-authorization | [kali.org](https://www.kali.org/tools/hamster-sidejack/) |
| modlishka              | `modlishka`              | Collection            | lab-synthetic-only  | [kali.org](https://www.kali.org/tools/modlishka/)        |

## Command and Control (49)

| Ferramenta                | Comando                     | Categorias oficiais                                                                  | Trava               | Link oficial                                                      |
| ------------------------- | --------------------------- | ------------------------------------------------------------------------------------ | ------------------- | ----------------------------------------------------------------- |
| metasploit-framework      | `metasploit-framework`      | Initial Access, Execution, Privilege Escalation, Command and Control                 | panel-authorization | [kali.org](https://www.kali.org/tools/metasploit-framework/)      |
| armitage                  | `armitage`                  | Execution, Command and Control                                                       | panel-authorization | [kali.org](https://www.kali.org/tools/armitage/)                  |
| crackmapexec              | `crackmapexec`              | Defense Evasion, Credential Access, Discovery, Lateral Movement, Command and Control | panel-authorization | [kali.org](https://www.kali.org/tools/crackmapexec/)              |
| evil-winrm                | `evil-winrm`                | Defense Evasion, Lateral Movement, Command and Control                               | panel-authorization | [kali.org](https://www.kali.org/tools/evil-winrm/)                |
| impacket-scripts          | `impacket-scripts`          | Defense Evasion, Lateral Movement, Command and Control                               | panel-authorization | [kali.org](https://www.kali.org/tools/impacket/)                  |
| netexec                   | `netexec`                   | Defense Evasion, Credential Access, Discovery, Lateral Movement, Command and Control | panel-authorization | [kali.org](https://www.kali.org/tools/netexec/)                   |
| xfreerdp                  | `xfreerdp`                  | Defense Evasion, Lateral Movement, Command and Control                               | panel-authorization | [kali.org](https://www.kali.org/tools/xfreerdp/)                  |
| smbclient                 | `smbclient`                 | Discovery, Command and Control                                                       | panel-authorization | [kali.org](https://www.kali.org/tools/smbclient/)                 |
| cadaver                   | `cadaver`                   | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/cadaver/)                   |
| minicom                   | `minicom`                   | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/minicom/)                   |
| dbd                       | `dbd`                       | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/dbd/)                       |
| ncat                      | `ncat`                      | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/ncat/)                      |
| netcat                    | `netcat`                    | Command and Control, Exfiltration                                                    | panel-authorization | [kali.org](https://www.kali.org/tools/netcat/)                    |
| penelope                  | `penelope`                  | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/penelope/)                  |
| powercat                  | `powercat`                  | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/powercat/)                  |
| sbd                       | `sbd`                       | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/sbd/)                       |
| socat                     | `socat`                     | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/socat/)                     |
| termineter                | `termineter`                | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/termineter/)                |
| chisel                    | `chisel`                    | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/chisel/)                    |
| chisel-common-binaries    | `chisel-common-binaries`    | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/chisel-common-binaries/)    |
| dns2tcpc                  | `dns2tcpc`                  | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/dns2tcpc/)                  |
| dns2tcpd                  | `dns2tcpd`                  | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/dns2tcpd/)                  |
| dnscat                    | `dnscat`                    | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/dnscat/)                    |
| iodine-client-start       | `iodine-client-start`       | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/iodine-client/)             |
| ligolo-agent              | `ligolo-agent`              | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/ligolo-agent/)              |
| ligolo-proxy              | `ligolo-proxy`              | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/ligolo-proxy/)              |
| ligolo-mp                 | `ligolo-mp`                 | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/ligolo-mp/)                 |
| ligolo-mp-client          | `ligolo-mp-client`          | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/ligolo-mp-client/)          |
| ligolo-ng-common-binaries | `ligolo-ng-common-binaries` | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/ligolo-ng-common-binaries/) |
| miredo                    | `miredo`                    | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/miredo/)                    |
| proxychains4              | `proxychains4`              | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/proxychains4/)              |
| proxytunnel               | `proxytunnel`               | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/proxytunnel/)               |
| ptunnel                   | `ptunnel`                   | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/ptunnel/)                   |
| pwnat                     | `pwnat`                     | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/pwnat/)                     |
| sshuttle                  | `sshuttle`                  | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/sshuttle/)                  |
| sslh                      | `sslh`                      | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/sslh/)                      |
| stunnel4                  | `stunnel4`                  | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/stunnel4/)                  |
| udptunnel                 | `udptunnel`                 | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/udptunnel/)                 |
| vopono                    | `vopono`                    | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/vopono/)                    |
| adaptixclient             | `adaptixclient`             | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/adaptixclient/)             |
| adaptixserver             | `adaptixserver`             | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/adaptixserver/)             |
| havoc                     | `havoc`                     | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/havoc/)                     |
| hoaxshell                 | `hoaxshell`                 | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/hoaxshell/)                 |
| koadic                    | `koadic`                    | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/koadic/)                    |
| powershell-empire         | `powershell-empire`         | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/powershell-empire/)         |
| sliver-client             | `sliver-client`             | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/sliver-client/)             |
| sliver-server             | `sliver-server`             | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/sliver-server/)             |
| starkiller-start          | `starkiller-start`          | Command and Control, Services and Other Tools                                        | panel-authorization | [kali.org](https://www.kali.org/tools/starkiller/)                |
| villain                   | `villain`                   | Command and Control                                                                  | panel-authorization | [kali.org](https://www.kali.org/tools/villain/)                   |

## Exfiltration (4)

| Ferramenta         | Comando              | Categorias oficiais               | Trava               | Link oficial                                     |
| ------------------ | -------------------- | --------------------------------- | ------------------- | ------------------------------------------------ |
| netcat             | `netcat`             | Command and Control, Exfiltration | panel-authorization | [kali.org](https://www.kali.org/tools/netcat/)   |
| impacket-smbserver | `impacket-smbserver` | Exfiltration                      | panel-authorization | [kali.org](https://www.kali.org/tools/impacket/) |
| goshs              | `goshs`              | Exfiltration                      | panel-authorization | [kali.org](https://www.kali.org/tools/goshs/)    |
| raven              | `raven`              | Exfiltration                      | panel-authorization | [kali.org](https://www.kali.org/tools/raven/)    |

## Impact (11)

| Ferramenta   | Comando        | Categorias oficiais | Trava               | Link oficial                                         |
| ------------ | -------------- | ------------------- | ------------------- | ---------------------------------------------------- |
| scapy        | `scapy`        | Discovery, Impact   | panel-authorization | [kali.org](https://www.kali.org/tools/scapy/)        |
| dhcpig       | `dhcpig`       | Impact              | panel-authorization | [kali.org](https://www.kali.org/tools/dhcpig/)       |
| goldeneye    | `goldeneye`    | Impact              | panel-authorization | [kali.org](https://www.kali.org/tools/goldeneye/)    |
| iaxflood     | `iaxflood`     | Impact              | panel-authorization | [kali.org](https://www.kali.org/tools/iaxflood/)     |
| inviteflood  | `inviteflood`  | Impact              | panel-authorization | [kali.org](https://www.kali.org/tools/inviteflood/)  |
| mdk3         | `mdk3`         | Impact              | panel-authorization | [kali.org](https://www.kali.org/tools/mdk3/)         |
| rtpflood     | `rtpflood`     | Impact              | panel-authorization | [kali.org](https://www.kali.org/tools/rtpflood/)     |
| siege        | `siege`        | Impact              | panel-authorization | [kali.org](https://www.kali.org/tools/siege/)        |
| slowhttptest | `slowhttptest` | Impact              | panel-authorization | [kali.org](https://www.kali.org/tools/slowhttptest/) |
| t50          | `t50`          | Impact              | panel-authorization | [kali.org](https://www.kali.org/tools/t50/)          |
| thc-ssl-dos  | `thc-ssl-dos`  | Impact              | panel-authorization | [kali.org](https://www.kali.org/tools/thc-ssl-dos/)  |

## Forensics (78)

| Ferramenta         | Comando              | Categorias oficiais                 | Trava               | Link oficial                                           |
| ------------------ | -------------------- | ----------------------------------- | ------------------- | ------------------------------------------------------ |
| chainsaw           | `chainsaw`           | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/chainsaw/)       |
| dc3dd              | `dc3dd`              | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/dc3dd/)          |
| dcfldd             | `dcfldd`             | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/dcfldd/)         |
| grokevt-addlog     | `grokevt-addlog`     | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/grokevt/)        |
| grokevt-builddb    | `grokevt-builddb`    | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/grokevt/)        |
| grokevt-findlogs   | `grokevt-findlogs`   | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/grokevt/)        |
| grokevt-parselog   | `grokevt-parselog`   | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/grokevt/)        |
| grokevt-ripdll     | `grokevt-ripdll`     | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/grokevt/)        |
| detect-it-easy     | `detect-it-easy`     | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/detect-it-easy/) |
| hexwalk            | `hexwalk`            | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/hexwalk/)        |
| missidentify       | `missidentify`       | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/missidentify/)   |
| pasco              | `pasco`              | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/pasco/)          |
| readpe             | `readpe`             | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/readpe/)         |
| readpst            | `readpst`            | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/readpst/)        |
| reglookup          | `reglookup`          | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/reglookup/)      |
| regripper          | `regripper`          | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/regripper/)      |
| rifiuti            | `rifiuti`            | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/rifiuti/)        |
| rifiuti2           | `rifiuti2`           | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/rifiuti2/)       |
| undbx              | `undbx`              | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/undbx/)          |
| vinetto            | `vinetto`            | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/vinetto/)        |
| ext3grep           | `ext3grep`           | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/ext3grep/)       |
| ext4magic          | `ext4magic`          | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/ext4magic/)      |
| extundelete        | `extundelete`        | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/extundelete/)    |
| foremost           | `foremost`           | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/foremost/)       |
| magicrescue        | `magicrescue`        | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/magicrescue/)    |
| myrescue           | `myrescue`           | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/myrescue/)       |
| photorec           | `photorec`           | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/photorec/)       |
| recoverdm          | `recoverdm`          | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/recoverdm/)      |
| recoverjpeg        | `recoverjpeg`        | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/recoverjpeg/)    |
| safecopy           | `safecopy`           | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/safecopy/)       |
| scalpel            | `scalpel`            | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/scalpel/)        |
| scrounge-ntfs      | `scrounge-ntfs`      | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/scrounge-ntfs/)  |
| testdisk           | `testdisk`           | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/testdisk/)       |
| affcat             | `affcat`             | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/afflib/)         |
| dd_rescue          | `dd_rescue`          | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/dd_rescue/)      |
| ewfacquire         | `ewfacquire`         | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/ewfacquire/)     |
| guymager           | `guymager`           | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/guymager/)       |
| pdfid              | `pdfid`              | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/pdfid/)          |
| pdf-parser         | `pdf-parser`         | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/pdf-parser/)     |
| autopsy            | `autopsy`            | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/autopsy/)        |
| blkcalc            | `blkcalc`            | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/blkcalc/)        |
| blkcat             | `blkcat`             | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/blkcat/)         |
| blkls              | `blkls`              | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/blkls/)          |
| blkstat            | `blkstat`            | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/blkstat/)        |
| ffind              | `ffind`              | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/ffind/)          |
| fls                | `fls`                | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/fls/)            |
| fsstat             | `fsstat`             | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/fsstat/)         |
| hfind              | `hfind`              | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/hfind/)          |
| icat               | `icat`               | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/icat/)           |
| ifind              | `ifind`              | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/ifind/)          |
| ils                | `ils`                | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/ils/)            |
| img_cat            | `img_cat`            | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/img_cat/)        |
| img_stat           | `img_stat`           | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/img_stat/)       |
| istat              | `istat`              | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/istat/)          |
| jcat               | `jcat`               | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/jcat/)           |
| jls                | `jls`                | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/jls/)            |
| mactime            | `mactime`            | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/mactime/)        |
| mmcat              | `mmcat`              | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/mmcat/)          |
| mmls               | `mmls`               | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/mmls/)           |
| mmstat             | `mmstat`             | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/mmstat/)         |
| sigfind            | `sigfind`            | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/sigfind/)        |
| sorter             | `sorter`             | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/sorter/)         |
| srch_strings       | `srch_strings`       | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/srch_strings/)   |
| tsk_comparedir     | `tsk_comparedir`     | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/tsk_comparedir/) |
| tsk_gettimes       | `tsk_gettimes`       | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/tsk_gettimes/)   |
| tsk_loaddb         | `tsk_loaddb`         | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/tsk_loaddb/)     |
| tsk_recover        | `tsk_recover`        | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/tsk_recover/)    |
| binwalk            | `binwalk`            | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/binwalk/)        |
| binwalk3           | `binwalk3`           | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/binwalk3/)       |
| bulk_extractor     | `bulk_extractor`     | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/bulk_extractor/) |
| chkrootkit         | `chkrootkit`         | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/chkrootkit/)     |
| galleta            | `galleta`            | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/galleta/)        |
| hashdeep           | `hashdeep`           | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/hashdeep/)       |
| rkhunter           | `rkhunter`           | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/rkhunter/)       |
| ssdeep             | `ssdeep`             | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/ssdeep/)         |
| unhide             | `unhide`             | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/unhide/)         |
| xplico-webui-start | `xplico-webui-start` | Forensics, Services and Other Tools | panel-authorization | [kali.org](https://www.kali.org/tools/xplico-webui/)   |
| yara               | `yara`               | Forensics                           | panel-authorization | [kali.org](https://www.kali.org/tools/yara/)           |

## Services and Other Tools (47)

| Ferramenta         | Comando              | Categorias oficiais                            | Trava               | Link oficial                                             |
| ------------------ | -------------------- | ---------------------------------------------- | ------------------- | -------------------------------------------------------- |
| gvm-start          | `gvm-start`          | Reconnaissance, Services and Other Tools       | panel-authorization | [kali.org](https://www.kali.org/tools/gvm/)              |
| maltego            | `maltego`            | Reconnaissance, Services and Other Tools       | panel-authorization | [kali.org](https://www.kali.org/tools/maltego/)          |
| code-oss           | `code-oss`           | Resource Development, Services and Other Tools | panel-authorization | [kali.org](https://www.kali.org/tools/code-oss/)         |
| gophish-start      | `gophish-start`      | Initial Access, Services and Other Tools       | panel-authorization | [kali.org](https://www.kali.org/tools/gophish/)          |
| beef-xss-start     | `beef-xss-start`     | Execution, Services and Other Tools            | lab-synthetic-only  | [kali.org](https://www.kali.org/tools/beef-xss/)         |
| bloodhound-start   | `bloodhound-start`   | Discovery, Services and Other Tools            | panel-authorization | [kali.org](https://www.kali.org/tools/bloodhound/)       |
| starkiller-start   | `starkiller-start`   | Command and Control, Services and Other Tools  | panel-authorization | [kali.org](https://www.kali.org/tools/starkiller/)       |
| xplico-webui-start | `xplico-webui-start` | Forensics, Services and Other Tools            | panel-authorization | [kali.org](https://www.kali.org/tools/xplico-webui/)     |
| cherrytree         | `cherrytree`         | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/cherrytree/)       |
| dradis-start       | `dradis-start`       | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/dradis/)           |
| faraday-start      | `faraday-start`      | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/faraday/)          |
| obsidian           | `obsidian`           | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/obsidian/)         |
| recordmydesktop    | `recordmydesktop`    | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/recordmydesktop/)  |
| redeye-start       | `redeye-start`       | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/redeye/)           |
| cutycapt           | `cutycapt`           | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/cutycapt/)         |
| eyewitness         | `eyewitness`         | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/eyewitness/)       |
| witnessme          | `witnessme`          | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/witnessme/)        |
| juice-shop-start   | `juice-shop-start`   | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/juice-shop/)       |
| dvwa-start         | `dvwa-start`         | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/dvwa/)             |
| beef-xss-stop      | `beef-xss-stop`      | Services and Other Tools                       | lab-synthetic-only  | [kali.org](https://www.kali.org/tools/beef-xss/)         |
| bloodhound-stop    | `bloodhound-stop`    | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/bloodhound/)       |
| defectdojo-start   | `defectdojo-start`   | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/defectdojo/)       |
| defectdojo-stop    | `defectdojo-stop`    | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/defectdojo/)       |
| dradis-stop        | `dradis-stop`        | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/dradis/)           |
| dvwa-stop          | `dvwa-stop`          | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/dvwa/)             |
| faraday-stop       | `faraday-stop`       | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/faraday/)          |
| gophish-stop       | `gophish-stop`       | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/gophish/)          |
| gvm-check-setup    | `gvm-check-setup`    | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/gvm-check-setup/)  |
| gvm-setup          | `gvm-setup`          | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/gvm-setup/)        |
| gvm-stop           | `gvm-stop`           | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/gvm/)              |
| juice-shop-stop    | `juice-shop-stop`    | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/juice-shop/)       |
| portspoof-start    | `portspoof-start`    | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/portspoof/)        |
| portspoof-stop     | `portspoof-stop`     | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/portspoof/)        |
| redeye-stop        | `redeye-stop`        | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/redeye/)           |
| starkiller-stop    | `starkiller-stop`    | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/starkiller/)       |
| thehive-start      | `thehive-start`      | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/thehive/)          |
| thehive-stop       | `thehive-stop`       | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/thehive/)          |
| xplico-webui-stop  | `xplico-webui-stop`  | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/xplico-webui/)     |
| arsenal-ng         | `arsenal-ng`         | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/arsenal-ng/)       |
| gemini-cli         | `gemini-cli`         | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/gemini-cli/)       |
| hexstrike_server   | `hexstrike_server`   | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/hexstrike_server/) |
| kali-server-mcp    | `kali-server-mcp`    | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/kali-server-mcp/)  |
| metasploitmcp      | `metasploitmcp`      | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/metasploitmcp/)    |
| pwsh               | `pwsh`               | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/pwsh/)             |
| snapper-gui        | `snapper-gui`        | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/snapper-gui/)      |
| shell-gpt          | `shell-gpt`          | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/shell-gpt/)        |
| tailscale          | `tailscale`          | Services and Other Tools                       | panel-authorization | [kali.org](https://www.kali.org/tools/tailscale/)        |

## Fontes oficiais

- Categorias e ferramentas: https://www.kali.org/tools/
- Lista completa de pacotes/comandos: https://www.kali.org/tools/all-tools/
- Documentação do Kali: https://www.kali.org/docs/
