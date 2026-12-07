# Jednostki

Jednostka to plik w formacie INI zgodnym z systemd. zenitd rozpoznaje pięć rodzajów: `.service`, `.target`, `.socket`,
`.timer` oraz `.mount`/`.swap` (wykonywane przez `mount`/`swapon`).

## Gdzie szukać plików

| Tryb | Katalogi (od najwyższego priorytetu) |
|---|---|
| system | `/etc/zenit/system`, `/run/zenit/system`, `/usr/local/lib/zenit/system`, `/usr/lib/zenit/system`, `/lib/zenit/system` |
| system + `SystemdUnitCompat=yes` | j.w., a potem odpowiedniki `systemd/system` (`/etc`, `/run`, `/usr/local/lib`, `/usr/lib`, `/lib`) |
| `--user` | `~/.config/zenit/user`, `/etc/zenit/user`, `/usr/lib/zenit/user` (+ `systemd/user` przy kompatybilności) |

Plik z wyższego katalogu przesłania ten sam plik z niższego. Dowiązanie symboliczne do `/dev/null` oznacza jednostkę
**zamaskowaną** (`zenitctl mask`).

## Drop-iny

`NAZWA.service.d/*.conf` są doklejane do jednostki w kolejności nazw, więc nadpisują wartości z pliku głównego. Pusta
wartość (`ExecStart=`) czyści listę zgromadzoną dotąd. Dla szablonu `foo@.service` działa też `foo@.service.d/`.

## Szablony i specyfikatory

`getty@tty1.service` jest instancją szablonu `getty@.service`. W wartościach dyrektyw działają specyfikatory:

| Znak | Znaczenie |
|---|---|
| `%n` / `%N` | pełna nazwa jednostki / nazwa bez sufiksu typu |
| `%p` | prefiks (nazwa przed `@`) |
| `%i` / `%I` | instancja (surowa / po odescapowaniu) |
| `%t` | katalog runtime (`/run` albo `$XDG_RUNTIME_DIR`) |
| `%S`, `%C`, `%L`, `%E` | katalog stanu, cache, logów, konfiguracji |
| `%u`, `%U`, `%h`, `%H` | użytkownik, jego UID, katalog domowy, nazwa hosta |
| `%%` | znak `%` |

## Sekcja `[Unit]` — zależności

| Dyrektywa | Znaczenie |
|---|---|
| `Requires=` | twarda zależność: start pociąga za sobą wskazane; ich awaria zatrzymuje tę jednostkę |
| `Wants=` | miękka zależność: wskazane są uruchamiane, ale ich awaria nie szkodzi |
| `Requisite=` | wymaga, by wskazane już działało; nie uruchamia go |
| `BindsTo=` | jak `Requires=`, a dodatkowo zatrzymanie wskazanej zatrzymuje tę jednostkę |
| `PartOf=` | restart/stop wskazanej propaguje się na tę jednostkę |
| `Conflicts=` | start jednej zatrzymuje drugą |
| `After=`, `Before=` | **tylko kolejność** — nie powoduje uruchomienia |
| `OnFailure=` | jednostki startowane po awarii tej jednostki |

Cele (`.target`) dostają niejawne `After=` na swoje `Requires=`/`Wants=`. Cykle porządku są wykrywane — zenitd zgłasza
ostrzeżenie, łamie cykl i dalej pomija przerwane krawędzie w czasie wykonania (system nie zawiesza się).

### Warunki i asercje

`Condition*=` sprawdzone przed startem: gdy fałszywy, jednostka jest pomijana (`condition-failed`) bez błędu. `Assert*=`
— gdy fałszywa, start kończy się błędem. Obsługiwane: `PathExists`, `PathIsDirectory`, `PathIsSymbolicLink`,
`PathIsReadWrite`, `PathIsMountPoint`, `FileNotEmpty`, `FileIsExecutable`, `DirectoryNotEmpty`, `Virtualization`,
`KernelCommandLine`, `Host`, `User`, `Architecture`, `Environment`. Prefiks `!` negację, `|` alternatywę.

```ini
[Unit]
Description=Tylko poza kontenerem
ConditionVirtualization=!container
ConditionPathExists=/dev/%I
```

## Usługi (`[Service]`)

### Typy

| Type | Kiedy usługa jest „gotowa” |
|---|---|
| `simple` | od razu po `fork` (domyślny) |
| `exec` | przyjmowany; obsługiwany tak samo jak `simple` |
| `forking` | gdy proces początkowy zakończy się (PID z `PIDFile=` albo odgadnięty) |
| `oneshot` | po zakończeniu poleceń; wiele `ExecStart=` wykonuje kolejno |
| `notify` | po `READY=1` wysłanym przez `sd_notify` na `NOTIFY_SOCKET` |
| `idle` | przyjmowany; obsługiwany tak samo jak `simple` (używany przez `getty@.service`) |

`Type=dbus` jest traktowany jak `simple` — zenitd nie implementuje D-Bus. Usługa bez `Type=` i bez `ExecStart=` jest
traktowana jako `oneshot`.

### Polecenia

`ExecStartPre`, `ExecStart`, `ExecStartPost`, `ExecReload`, `ExecStop`, `ExecStopPost`. Modyfikatory przed ścieżką: `-`
(ignoruj błąd), `@` (osobne `argv[0]`). W argumentach działają `$VAR`, `${VAR}` i `$MAINPID`. Ścieżka programu musi być
bezwzględna.

### Restart i nadzór

```ini
Restart=on-failure          # no | always | on-success | on-failure | on-abnormal | on-abort | on-watchdog
RestartSec=2s
StartLimitIntervalSec=10s   # po przekroczeniu burst: failed (start-limit-hit)
StartLimitBurst=5
TimeoutStartSec=90s
TimeoutStopSec=90s
WatchdogSec=30s             # usługa musi słać WATCHDOG=1
```

Zatrzymanie: `ExecStop` → `KillSignal` (domyślnie SIGTERM, wg `KillMode`) → po limicie `SIGKILL` (`SendSIGKILL`) → oczekiwanie
na pusty cgroup → `ExecStopPost`.

### Zasoby i izolacja

cgroup v2 na jednostkę: `MemoryMax`, `MemoryHigh`, `MemoryMin`, `MemorySwapMax`, `CPUWeight`, `CPUQuota`, `TasksMax`,
`IOWeight`. Izolacja: `User`, `Group`, `NoNewPrivileges`, `PrivateTmp`, `PrivateNetwork`, `ProtectSystem`, `ProtectHome`,
`ReadOnlyPaths`, `ReadWritePaths`, `InaccessiblePaths`, `CapabilityBoundingSet`, `AmbientCapabilities`, rlimity `Limit*`,
katalogi `RuntimeDirectory=`, `StateDirectory=`, `CacheDirectory=`, `LogsDirectory=`, `ConfigurationDirectory=`.

### Wejście/wyjście

`StandardInput=` (`null`, `tty`...), `StandardOutput=`/`StandardError=`: `null`, `inherit`, `journal`, `syslog`, `kmsg`,
`tty`, `file:`, `append:`, `truncate:`. Domyślnie stdout/stderr trafiają do dziennika zenitd.

## Gniazda (`[Socket]`)

```ini
[Socket]
ListenStream=/run/echo.sock      # unix, @abstrakcyjne, port, host:port, [v6]:port
ListenDatagram=/run/echo.dgram
SocketMode=0660
Backlog=128
```

zenitd nasłuchuje sam i startuje powiązaną usługę (`Service=` lub o tej samej nazwie) przy pierwszym połączeniu, przekazując
deskryptory przez `LISTEN_FDS`, `LISTEN_PID`, `LISTEN_FDNAMES` — `sd_listen_fds()` działa bez zmian. **`Accept=yes` nie jest
obsługiwane.**

## Timery (`[Timer]`)

| Dyrektywa | Znaczenie |
|---|---|
| `OnCalendar=` | wyrażenie kalendarzowe: skróty (`daily`, `weekly`...), dni tygodnia, `*`, listy `a,b`, zakresy `a..b`, kroki `/n` |
| `OnBootSec=`, `OnStartupSec=` | po czasie od startu systemu / menedżera |
| `OnActiveSec=` | po czasie od aktywacji timera |
| `OnUnitActiveSec=`, `OnUnitInactiveSec=` | po czasie od ostatniej aktywacji / dezaktywacji powiązanej jednostki |
| `Persistent=yes` | nadrabia przegapiony termin po starcie |

```ini
[Timer]
OnCalendar=*-*-* 03:30:00
Persistent=true
```

## Instalacja jednostek

Sekcja `[Install]`: `WantedBy=` (symlink w `CEL.wants/`), `RequiredBy=` (`CEL.requires/`), `Alias=`, `Also=`,
`DefaultInstance=`. `zenitctl enable|disable` tworzy i usuwa symlinki; `mask` podmienia jednostkę na `/dev/null`.

## Kontrola poprawności

```sh
zenitctl verify NAZWA...        # też: zenitctl analyze verify NAZWA...
```

Zob. [CLI.md](CLI.md#verify) — polecenie działa offline i wykrywa m.in. brakujące zależności, względne ścieżki w `ExecStart=`
i niekompletne sockety/timery.
