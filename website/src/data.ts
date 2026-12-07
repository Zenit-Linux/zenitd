export interface DocInfo { id: string; title: string; file: string; summary: string; }

export const DOCS: readonly DocInfo[] = [
  { id: "readme", title: "O projekcie", file: "README.md", summary: "po co zenitd, co potrafi, układ repozytorium" },
  { id: "getting-started", title: "Szybki start", file: "GETTING-STARTED.md", summary: "budowanie, instalacja, tryby, pierwsza usługa" },
  { id: "units", title: "Jednostki", file: "UNITS.md", summary: "service, target, socket, timer — zależności, restarty, izolacja" },
  { id: "cli", title: "Polecenia", file: "CLI.md", summary: "zenitctl, journalctl, shutdown, notify, verify" },
  { id: "config", title: "Konfiguracja", file: "CONFIG.md", summary: "zenit.conf, ścieżki, dziennik, zgodność z systemd" },
  { id: "compat", title: "Zgodność z systemd", file: "COMPAT.md", summary: "obsługiwane dyrektywy i polecenia, co jest udawane" },
  { id: "architecture", title: "Architektura", file: "ARCHITECTURE.md", summary: "warstwy, pętla zdarzeń, silnik zadań, zamykanie" },
  { id: "extern", title: "libc i ABI", file: "EXTERN.md", summary: "extern, struktury w pamięci, status weryfikacji" },
  { id: "testing", title: "Testy", file: "TESTING.md", summary: "zestawy testów, fałszywy Sys, testy na żywo i w VM" },
  { id: "changes", title: "Zmiany", file: "CHANGES.md", summary: "historia zmian i naprawionych błędów" },
];

// ───────────── dyrektywy ─────────────

export type Support = "full" | "partial" | "unsupported";
export interface Directive { section: "Unit" | "Service" | "Socket" | "Timer" | "Install"; name: string; summary: string; support: Support; }

const d = (section: Directive["section"], name: string, summary: string, support: Support = "full"): Directive => ({ section, name, summary, support });

export const DIRECTIVES: readonly Directive[] = [
  d("Unit", "Description", "opis jednostki pokazywany w status i list-units"),
  d("Unit", "Requires", "twarda zależność: start pociąga wskazane jednostki, ich awaria zatrzymuje tę"),
  d("Unit", "Wants", "miękka zależność: wskazane są startowane, ich awaria nie szkodzi"),
  d("Unit", "Requisite", "wymaga, by wskazana jednostka już działała; nie startuje jej"),
  d("Unit", "BindsTo", "jak Requires, a zatrzymanie wskazanej zatrzymuje tę jednostkę"),
  d("Unit", "PartOf", "stop/restart wskazanej jednostki propaguje się na tę"),
  d("Unit", "Conflicts", "start jednej jednostki zatrzymuje drugą"),
  d("Unit", "Before", "kolejność: ta jednostka startuje przed wskazanymi (bez zależności)"),
  d("Unit", "After", "kolejność: ta jednostka startuje po wskazanych (bez zależności)"),
  d("Unit", "OnFailure", "jednostki startowane po awarii tej jednostki"),
  d("Unit", "DefaultDependencies", "niejawne zależności (basic.target, shutdown.target); domyślnie yes"),
  d("Unit", "AllowIsolate", "pozwala na isolate tej jednostki (cele)"),
  d("Unit", "IgnoreOnIsolate", "nie zatrzymuj przy isolate"),
  d("Unit", "RefuseManualStart", "odmawia ręcznego startu"),
  d("Unit", "StartLimitIntervalSec", "okno liczenia startów (też akceptowane w [Service])"),
  d("Unit", "StartLimitBurst", "maks. liczba startów w oknie; po przekroczeniu start-limit-hit"),
  d("Unit", "ConditionPathExists", "pomija jednostkę, gdy ścieżka nie istnieje (condition-failed)"),
  d("Unit", "ConditionPathIsDirectory", "warunek: ścieżka jest katalogiem"),
  d("Unit", "ConditionPathIsSymbolicLink", "warunek: ścieżka jest dowiązaniem symbolicznym"),
  d("Unit", "ConditionPathIsReadWrite", "warunek: ścieżka jest zapisywalna"),
  d("Unit", "ConditionPathIsMountPoint", "warunek: ścieżka jest punktem montowania"),
  d("Unit", "ConditionFileNotEmpty", "warunek: plik istnieje i nie jest pusty"),
  d("Unit", "ConditionFileIsExecutable", "warunek: plik jest wykonywalny"),
  d("Unit", "ConditionDirectoryNotEmpty", "warunek: katalog nie jest pusty"),
  d("Unit", "ConditionVirtualization", "warunek: typ wirtualizacji (np. !container)"),
  d("Unit", "ConditionKernelCommandLine", "warunek: parametr w /proc/cmdline"),
  d("Unit", "ConditionHost", "warunek: nazwa hosta"),
  d("Unit", "ConditionUser", "warunek: użytkownik uruchamiający"),
  d("Unit", "ConditionArchitecture", "warunek: architektura procesora"),
  d("Unit", "ConditionEnvironment", "warunek: zmienna środowiska menedżera"),
  d("Unit", "AssertPathExists", "jak ConditionPathExists, ale niespełnienie kończy start błędem"),

  d("Service", "Type", "simple, exec, forking, oneshot, notify, idle (dbus ≙ simple)"),
  d("Service", "ExecStart", "polecenie główne; modyfikatory - i @; $VAR, ${VAR}, $MAINPID"),
  d("Service", "ExecStartPre", "polecenia przed ExecStart"),
  d("Service", "ExecStartPost", "polecenia po starcie"),
  d("Service", "ExecReload", "polecenie dla reload"),
  d("Service", "ExecStop", "polecenie zatrzymania przed sygnałami"),
  d("Service", "ExecStopPost", "polecenia po zatrzymaniu"),
  d("Service", "Restart", "no, always, on-success, on-failure, on-abnormal, on-abort, on-watchdog"),
  d("Service", "RestartSec", "opóźnienie automatycznego restartu"),
  d("Service", "RestartPreventExitStatus", "kody wyjścia, po których nie restartować"),
  d("Service", "RestartForceExitStatus", "kody wyjścia, po których zawsze restartować"),
  d("Service", "SuccessExitStatus", "dodatkowe kody uznawane za sukces"),
  d("Service", "RemainAfterExit", "zostań aktywna po zakończeniu procesu (oneshot)"),
  d("Service", "PIDFile", "plik z PID-em głównego procesu (forking)"),
  d("Service", "NotifyAccess", "kto może słać sd_notify; włącza NOTIFY_SOCKET"),
  d("Service", "WatchdogSec", "usługa musi słać WATCHDOG=1 w tym odstępie"),
  d("Service", "TimeoutSec", "skrót dla TimeoutStartSec i TimeoutStopSec"),
  d("Service", "TimeoutStartSec", "limit czasu startu"),
  d("Service", "TimeoutStopSec", "limit czasu zatrzymania przed SIGKILL"),
  d("Service", "KillMode", "control-group, process, mixed, none"),
  d("Service", "KillSignal", "sygnał zatrzymania (domyślnie SIGTERM)"),
  d("Service", "SendSIGKILL", "czy wysłać SIGKILL po przekroczeniu limitu"),
  d("Service", "SendSIGHUP", "czy wysłać SIGHUP po SIGTERM"),
  d("Service", "User", "użytkownik procesu"),
  d("Service", "Group", "grupa procesu"),
  d("Service", "SupplementaryGroups", "dodatkowe grupy"),
  d("Service", "WorkingDirectory", "katalog roboczy"),
  d("Service", "RootDirectory", "chroot dla procesu"),
  d("Service", "Environment", "zmienne środowiska KEY=VAL"),
  d("Service", "EnvironmentFile", "plik ze zmiennymi środowiska"),
  d("Service", "PassEnvironment", "zmienne przekazywane z menedżera"),
  d("Service", "UMask", "umask procesu"),
  d("Service", "Nice", "priorytet nice"),
  d("Service", "LimitNOFILE", "rlimit liczby plików (wartość lub inf)"),
  d("Service", "LimitNPROC", "rlimit liczby procesów"),
  d("Service", "LimitCORE", "rlimit rozmiaru core"),
  d("Service", "LimitMEMLOCK", "rlimit zablokowanej pamięci"),
  d("Service", "StandardInput", "null, tty, ..."),
  d("Service", "StandardOutput", "null, inherit, journal, syslog, kmsg, tty, file:, append:, truncate:"),
  d("Service", "StandardError", "jak StandardOutput"),
  d("Service", "TTYPath", "terminal dla StandardInput=tty"),
  d("Service", "SyslogIdentifier", "identyfikator wpisów w dzienniku"),
  d("Service", "NoNewPrivileges", "blokuje zdobywanie uprawnień (setuid)"),
  d("Service", "PrivateTmp", "prywatny /tmp i /var/tmp"),
  d("Service", "PrivateNetwork", "osobna przestrzeń nazw sieci"),
  d("Service", "ProtectSystem", "system plików tylko do odczytu dla procesu"),
  d("Service", "ProtectHome", "ukrywa lub blokuje /home"),
  d("Service", "ReadOnlyPaths", "ścieżki tylko do odczytu"),
  d("Service", "ReadWritePaths", "wyjątki od ProtectSystem"),
  d("Service", "InaccessiblePaths", "ścieżki niedostępne"),
  d("Service", "CapabilityBoundingSet", "górna granica capabilities"),
  d("Service", "AmbientCapabilities", "capabilities dziedziczone po zmianie użytkownika"),
  d("Service", "RuntimeDirectory", "tworzy katalog w /run i usuwa po zatrzymaniu"),
  d("Service", "StateDirectory", "tworzy katalog w /var/lib"),
  d("Service", "CacheDirectory", "tworzy katalog w /var/cache"),
  d("Service", "LogsDirectory", "tworzy katalog w /var/log"),
  d("Service", "ConfigurationDirectory", "tworzy katalog w /etc"),
  d("Service", "MemoryMax", "twardy limit pamięci (cgroup v2 memory.max)"),
  d("Service", "MemoryHigh", "miękki limit pamięci"),
  d("Service", "MemoryMin", "gwarantowana pamięć"),
  d("Service", "MemorySwapMax", "limit swapu"),
  d("Service", "TasksMax", "limit liczby zadań (pids.max)"),
  d("Service", "CPUWeight", "waga CPU (cpu.weight)"),
  d("Service", "CPUQuota", "limit CPU w procentach"),
  d("Service", "IOWeight", "waga I/O"),
  d("Service", "DynamicUser", "dynamiczni użytkownicy — nieobsługiwane", "unsupported"),
  d("Service", "PrivateDevices", "minimalny /dev — nieobsługiwane", "unsupported"),
  d("Service", "ProtectKernelTunables", "nieobsługiwane (ostrzeżenie)", "unsupported"),
  d("Service", "ProtectControlGroups", "nieobsługiwane (ostrzeżenie)", "unsupported"),
  d("Service", "RestrictAddressFamilies", "nieobsługiwane (ostrzeżenie)", "unsupported"),
  d("Service", "SystemCallFilter", "filtry seccomp — nieobsługiwane", "unsupported"),
  d("Service", "MemoryDenyWriteExecute", "nieobsługiwane (ostrzeżenie)", "unsupported"),
  d("Service", "RestrictNamespaces", "nieobsługiwane (ostrzeżenie)", "unsupported"),
  d("Service", "LockPersonality", "nieobsługiwane (ostrzeżenie)", "unsupported"),

  d("Socket", "ListenStream", "gniazdo strumieniowe: ścieżka unix, @abstrakcyjne, port, host:port, [v6]:port"),
  d("Socket", "ListenDatagram", "gniazdo datagramowe (unix)", "partial"),
  d("Socket", "Accept", "tylko no; Accept=yes kończy się błędem", "partial"),
  d("Socket", "Backlog", "długość kolejki listen()"),
  d("Socket", "SocketMode", "uprawnienia gniazda unix"),
  d("Socket", "SocketUser", "właściciel gniazda"),
  d("Socket", "SocketGroup", "grupa gniazda"),
  d("Socket", "DirectoryMode", "uprawnienia tworzonych katalogów"),
  d("Socket", "FileDescriptorName", "nazwa w LISTEN_FDNAMES"),
  d("Socket", "Service", "usługa aktywowana gniazdem (domyślnie o tej samej nazwie)"),
  d("Socket", "ListenFIFO", "nieobsługiwane", "unsupported"),
  d("Socket", "ListenSequentialPacket", "nieobsługiwane", "unsupported"),

  d("Timer", "OnCalendar", "wyrażenie kalendarzowe: skróty, dni tygodnia, *, listy, zakresy .., kroki /"),
  d("Timer", "OnBootSec", "po czasie od startu systemu"),
  d("Timer", "OnStartupSec", "po czasie od startu menedżera"),
  d("Timer", "OnActiveSec", "po czasie od aktywacji timera"),
  d("Timer", "OnUnitActiveSec", "po czasie od ostatniej aktywacji jednostki"),
  d("Timer", "OnUnitInactiveSec", "po czasie od ostatniej dezaktywacji jednostki"),
  d("Timer", "Persistent", "nadrabia przegapione terminy po starcie"),
  d("Timer", "Unit", "jednostka aktywowana przez timer"),

  d("Install", "WantedBy", "enable tworzy symlink w CEL.wants/"),
  d("Install", "RequiredBy", "enable tworzy symlink w CEL.requires/"),
  d("Install", "Alias", "dodatkowa nazwa jednostki"),
  d("Install", "Also", "jednostki włączane razem z tą"),
  d("Install", "DefaultInstance", "instancja domyślna dla szablonu"),
];

// ───────────── polecenia ─────────────

export interface Command { id: string; group: string; usage: string; summary: string; offline: boolean; }

const c = (id: string, group: string, usage: string, summary: string, offline = false): Command => ({ id, group, usage, summary, offline });

export const COMMANDS: readonly Command[] = [
  c("start", "Cykl życia", "zenitctl start [--no-block] UNIT...", "uruchamia jednostki i ich zależności"),
  c("stop", "Cykl życia", "zenitctl stop [--no-block] UNIT...", "zatrzymuje jednostki"),
  c("restart", "Cykl życia", "zenitctl restart UNIT...", "zatrzymuje i uruchamia ponownie"),
  c("reload", "Cykl życia", "zenitctl reload UNIT...", "wykonuje ExecReload"),
  c("try-restart", "Cykl życia", "zenitctl try-restart UNIT...", "restartuje tylko działające jednostki"),
  c("kill", "Cykl życia", "zenitctl kill [--signal=SIG] [--kill-whom=main|all] UNIT", "wysyła sygnał do procesów jednostki"),
  c("reset-failed", "Cykl życia", "zenitctl reset-failed [UNIT...]", "czyści stan failed i licznik startów"),
  c("status", "Informacje", "zenitctl status [UNIT...] [-n N]", "stan jednostki, PID, pamięć, ostatnie wpisy dziennika"),
  c("show", "Informacje", "zenitctl show UNIT [-p WŁAŚCIWOŚĆ] [--value]", "właściwości w formacie KLUCZ=WARTOŚĆ"),
  c("is-active", "Informacje", "zenitctl is-active UNIT...", "kod 0 gdy aktywna, 3 w przeciwnym razie"),
  c("is-failed", "Informacje", "zenitctl is-failed UNIT...", "kod 0 gdy jednostka jest w stanie failed"),
  c("list-units", "Informacje", "zenitctl list-units [-a] [-t TYP] [--state=S] [--failed]", "tabela załadowanych jednostek"),
  c("list-jobs", "Informacje", "zenitctl list-jobs", "oczekujące i wykonywane zadania"),
  c("list-timers", "Informacje", "zenitctl list-timers", "kiedy uruchomią się timery"),
  c("list-sockets", "Informacje", "zenitctl list-sockets", "nasłuchujące gniazda i ich usługi"),
  c("list-dependencies", "Informacje", "zenitctl list-dependencies [UNIT] [--reverse]", "drzewo zależności"),
  c("cat", "Informacje", "zenitctl cat UNIT...", "plik jednostki i drop-iny", true),
  c("analyze", "Informacje", "zenitctl analyze [time|blame]", "czasy startu jednostek"),
  c("verify", "Informacje", "zenitctl verify UNIT... (też: analyze verify)", "sprawdza pliki jednostek offline: brakujące zależności, ścieżki, niekompletne sockety i timery", true),
  c("is-system-running", "Informacje", "zenitctl is-system-running", "running, degraded, starting albo offline"),
  c("enable", "Pliki jednostek", "zenitctl enable [--now] [--no-reload] UNIT...", "tworzy symlinki z [Install]", true),
  c("disable", "Pliki jednostek", "zenitctl disable [--now] UNIT...", "usuwa symlinki", true),
  c("mask", "Pliki jednostek", "zenitctl mask UNIT...", "podmienia jednostkę na /dev/null", true),
  c("unmask", "Pliki jednostek", "zenitctl unmask UNIT...", "usuwa maskę", true),
  c("is-enabled", "Pliki jednostek", "zenitctl is-enabled UNIT...", "enabled, disabled, static, alias lub masked", true),
  c("list-unit-files", "Pliki jednostek", "zenitctl list-unit-files [-t TYP] [--state=S]", "wszystkie pliki jednostek i ich stan", true),
  c("get-default", "Cele", "zenitctl get-default", "cel domyślny", true),
  c("set-default", "Cele", "zenitctl set-default CEL", "ustawia cel domyślny", true),
  c("isolate", "Cele", "zenitctl isolate CEL", "uruchamia cel i zatrzymuje resztę (skróty: default, rescue, emergency)"),
  c("daemon-reload", "System", "zenitctl daemon-reload", "ponownie wczytuje jednostki z dysku"),
  c("poweroff", "System", "zenitctl poweroff|reboot|halt|kexec", "zamyka system"),
  c("show-environment", "System", "zenitctl show-environment | set-environment K=V | unset-environment K", "środowisko menedżera"),
];

// ───────────── przykłady ─────────────

export interface ExampleFile { name: string; code: string; lang: string; }
export interface Example { id: string; title: string; description: string; files: readonly ExampleFile[]; source?: string; }

export const EXAMPLES: readonly Example[] = [
  { id: "hello", title: "Prosta usługa", source: "hello.service",
    description: "Serwer HTTP z restartem po awarii, izolacją i limitem pamięci.",
    files: [{ name: "/etc/zenit/system/hello.service", lang: "ini", code: `[Unit]
Description=Przykładowa usługa
After=network.target

[Service]
Type=simple
ExecStart=/usr/bin/python3 -m http.server 8080
User=nobody
Restart=on-failure
RestartSec=2s
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=strict
ProtectHome=yes
MemoryMax=256M

[Install]
WantedBy=multi-user.target
` }] },
  { id: "backup", title: "Kopia nocna (timer)", source: "backup.timer",
    description: "Usługa oneshot uruchamiana przez timer codziennie o 03:30; Persistent nadrabia przegapiony termin.",
    files: [
      { name: "/etc/zenit/system/backup.service", lang: "ini", code: `[Unit]
Description=Kopia zapasowa

[Service]
Type=oneshot
ExecStart=/usr/local/bin/backup.sh
Nice=10
` },
      { name: "/etc/zenit/system/backup.timer", lang: "ini", code: `[Unit]
Description=Nocna kopia zapasowa

[Timer]
OnCalendar=*-*-* 03:30:00
Persistent=true

[Install]
WantedBy=timers.target
` }] },
  { id: "echo", title: "Aktywacja gniazdem", source: "echo.socket",
    description: "Usługa startuje przy pierwszym połączeniu; deskryptory przychodzą przez LISTEN_FDS.",
    files: [{ name: "/etc/zenit/system/echo.socket", lang: "ini", code: `[Unit]
Description=Gniazdo echo

[Socket]
ListenStream=/run/echo.sock
SocketMode=0660

[Install]
WantedBy=sockets.target
` }] },
  { id: "dropin", title: "Drop-in", description: "Nadpisanie wartości bez edycji pliku z pakietu; pusta wartość czyści listę.",
    files: [{ name: "/etc/zenit/system/hello.service.d/limits.conf", lang: "ini", code: `[Service]
MemoryMax=512M
Restart=always
# czyści ExecStart z pliku głównego i ustawia nowy
ExecStart=
ExecStart=/usr/bin/python3 -m http.server 9090
` }] },
  { id: "template", title: "Szablon instancji", description: "Jeden plik dla wielu instancji: %I to nazwa terminala.",
    files: [
      { name: "/usr/lib/zenit/system/getty@.service", lang: "ini", code: `[Unit]
Description=Konsola logowania na %I
After=basic.target
ConditionPathExists=/dev/%I

[Service]
ExecStart=-/sbin/agetty -o '-p -- \\u' --noclear %I linux
Type=idle
Restart=always
TTYPath=/dev/%I
StandardInput=tty
StandardOutput=tty

[Install]
WantedBy=getty.target
DefaultInstance=tty1
` },
      { name: "powłoka", lang: "sh", code: `zenitctl enable getty@tty2      # symlink getty@tty2.service w getty.target.wants
zenitctl status getty@tty2
` }] },
  { id: "verify", title: "Kontrola w CI", description: "zenitctl verify działa bez demona — nadaje się do sprawdzania jednostek przed wdrożeniem.",
    files: [{ name: "powłoka", lang: "sh", code: `# kod wyjścia 1 przy błędach, 0 przy samych uwagach
zenitctl verify hello.service backup.service backup.timer echo.socket || exit 1

# tylko błędy, bez uwag
zenitctl verify -q nginx.service
` }] },
  { id: "sdnotify", title: "Usługa notify", description: "Usługa zgłasza gotowość przez sd_notify; zenitd tworzy NOTIFY_SOCKET.",
    files: [
      { name: "/etc/zenit/system/app.service", lang: "ini", code: `[Service]
Type=notify
ExecStart=/usr/local/bin/app
WatchdogSec=30s
Restart=on-failure
` },
      { name: "skrypt usługi", lang: "sh", code: `systemd-notify --ready --status="Nasłuchuję na :8080"
while true; do
    systemd-notify WATCHDOG=1
    sleep 10
done
` }] },
];

// ───────────── moduły źródłowe ─────────────

export interface ModuleInfo { name: string; file: string; layer: "system" | "logika" | "jednostki" | "demon" | "klient"; summary: string; }

export const SOURCE_MODULES: readonly ModuleInfo[] = [
  { name: "mem", file: "src/mem.zsharp", layer: "system", summary: "surowa pamięć dla struktur C (peek/poke przez memset/memcmp)" },
  { name: "sys", file: "src/sys.zsharp", layer: "system", summary: "jedyny moduł dotykający systemu: fork/exec, epoll, gniazda, mount, cgroup (libc przez extern)" },
  { name: "util", file: "src/util.zsharp", layer: "logika", summary: "napisy, czas, nazwy jednostek, specyfikatory, formatowanie" },
  { name: "ini", file: "src/ini.zsharp", layer: "logika", summary: "parser plików INI" },
  { name: "unit", file: "src/unit.zsharp", layer: "jednostki", summary: "model jednostki, znane dyrektywy, zależności domyślne" },
  { name: "loader", file: "src/loader.zsharp", layer: "jednostki", summary: "wyszukiwanie plików, drop-iny, szablony, enable/disable/mask" },
  { name: "graph", file: "src/graph.zsharp", layer: "jednostki", summary: "plany startu i stopu, sortowanie topologiczne, łamanie cykli" },
  { name: "calendar", file: "src/calendar.zsharp", layer: "logika", summary: "wyrażenia OnCalendar" },
  { name: "journal", file: "src/journal.zsharp", layer: "logika", summary: "dziennik: zapis, rotacja, filtrowanie, formatowanie" },
  { name: "proto", file: "src/proto.zsharp", layer: "demon", summary: "protokół gniazda sterującego" },
  { name: "config", file: "src/config.zsharp", layer: "demon", summary: "zenit.conf, ścieżki, parametry jądra" },
  { name: "cgroup", file: "src/cgroup.zsharp", layer: "demon", summary: "cgroup v2 na jednostkę" },
  { name: "execspec", file: "src/execspec.zsharp", layer: "demon", summary: "specyfikacja uruchomienia procesu z dyrektyw" },
  { name: "runtime", file: "src/runtime.zsharp", layer: "jednostki", summary: "stan jednostek (Target), warunki i asercje" },
  { name: "service", file: "src/service.zsharp", layer: "jednostki", summary: "maszyna stanów usługi" },
  { name: "socket", file: "src/socket.zsharp", layer: "jednostki", summary: "aktywacja gniazdem" },
  { name: "timer", file: "src/timer.zsharp", layer: "jednostki", summary: "timery monotoniczne i kalendarzowe" },
  { name: "manager", file: "src/manager.zsharp", layer: "demon", summary: "rejestr jednostek, silnik zadań, pętla zdarzeń, zamykanie" },
  { name: "boot", file: "src/boot.zsharp", layer: "demon", summary: "rozruch PID 1: mounty API, hostname, machine-id, wybór celu" },
  { name: "control", file: "src/control.zsharp", layer: "demon", summary: "serwer poleceń sterujących" },
  { name: "ctl", file: "src/ctl.zsharp", layer: "klient", summary: "zenitctl: argumenty, widoki, pliki jednostek, verify" },
  { name: "compat", file: "src/compat.zsharp", layer: "klient", summary: "aplety zgodności: journalctl, shutdown, telinit, systemd-notify" },
];

// ───────────── status ─────────────

export interface Area { id: string; title: string; health: "done" | "partial" | "planned"; done: string[]; todo: string[]; }

export const AREAS: readonly Area[] = [
  { id: "units", title: "Jednostki i zależności", health: "done",
    done: ["service, target, socket, timer, mount, swap", "Requires/Wants/Requisite/BindsTo/PartOf/Conflicts/After/Before/OnFailure", "szablony, drop-iny, aliasy, maskowanie, isolate", "cykle porządku nie zawieszają systemu"],
    todo: ["jednostki .path, .device, .scope, .slice (slice = pusty cel)"] },
  { id: "supervision", title: "Nadzór usług", health: "done",
    done: ["wszystkie typy Restart=, limity startów, timeouty, KillMode", "watchdog i sd_notify (READY, STATUS, MAINPID, WATCHDOG, RELOADING)", "aktywacja gniazdem (LISTEN_FDS)"],
    todo: ["Accept=yes w .socket", "ListenFIFO, ListenSequentialPacket"] },
  { id: "isolation", title: "Zasoby i izolacja", health: "partial",
    done: ["cgroup v2: pamięć, CPU, zadania, I/O", "User/Group, rlimity, NoNewPrivileges, PrivateTmp, PrivateNetwork, ProtectSystem/Home", "capabilities: bounding i ambient"],
    todo: ["DynamicUser", "filtry seccomp (SystemCallFilter)", "PrivateDevices, ProtectKernel*, RestrictNamespaces"] },
  { id: "journal", title: "Dziennik", health: "done",
    done: ["stdout/stderr usług i /dev/log", "rotacja i trwałe przechowywanie", "journalctl: -u -n -f -b -p -g -S -o"], todo: [] },
  { id: "pid1", title: "PID 1", health: "done",
    done: ["mounty API, cgroup2, hostname, machine-id", "zbieranie zombie, Ctrl-Alt-Del", "zamykanie: stop usług, SIGTERM/SIGKILL, sync, umount, reboot(2)", "tryb awaryjny, tryb kontenera, tryb --user"],
    todo: ["daemon-reexec ze zachowaniem stanu", "opóźnione shutdown z anulowaniem"] },
  { id: "tooling", title: "Narzędzia i zgodność", health: "done",
    done: ["zenitctl/systemctl, journalctl, shutdown, telinit, systemd-notify", "zenitctl verify — kontrola plików jednostek offline"],
    todo: ["edit, preset, link, revert", "D-Bus org.freedesktop.systemd1 (poza zakresem)"] },
  { id: "verification", title: "Weryfikacja", health: "partial",
    done: ["testy logiki na fałszywym Sys", "testy na żywo w trybie --user", "PID 1 w QEMU: 23 sprawdzenia"],
    todo: ["testy jednostkowe src/sys.zsharp na prawdziwej libc", "natywny backend Z# nie linkuje jeszcze extern i klas — zenitd działa jako pakiet .zbc"] },
];
