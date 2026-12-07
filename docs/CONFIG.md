# Konfiguracja

Plik `/etc/zenit/zenit.conf` (format INI, sekcja `[Manager]`). Wszystkie wpisy są opcjonalne; wzór: `data/conf/zenit.conf`.

| Klucz | Domyślnie | Znaczenie |
|---|---|---|
| `DefaultTarget` | `default.target` → `multi-user.target` | cel startowy, gdy parametry jądra go nie zmieniają |
| `DefaultTimeoutStartSec` | `90s` | limit startu jednostki |
| `DefaultTimeoutStopSec` | `90s` | limit zatrzymania jednostki |
| `DefaultRestartSec` | `100ms` | opóźnienie automatycznego restartu |
| `DefaultStartLimitIntervalSec` | `10s` | okno liczenia startów |
| `DefaultStartLimitBurst` | `5` | maks. liczba startów w oknie |
| `ShutdownTimeoutSec` | `120s` | łączny limit zamykania systemu |
| `DefaultEnvironment` | — | zmienne środowiska dla wszystkich usług (`A=1 B=2`) |
| `DefaultLimitNOFILE` | — | domyślny rlimit plików (`1024:524288`) |
| `CtrlAltDelUnit` | `reboot.target` | cel uruchamiany przez Ctrl-Alt-Del |
| `LogLevel` | `6` | poziom logowania samego zenitd (0–7) |
| `LogMaxFileSize` | `16M` | rozmiar pliku dziennika przed rotacją |
| `LogKeepFiles` | `4` | liczba zachowywanych plików rotacji |
| `SystemdUnitCompat` | `yes` | czytaj też katalogi jednostek systemd |
| `CompatSdBooted` | `no` | utwórz `/run/systemd/system` (programy wykrywają „uruchomiony przez systemd”) |

Wartości czasu: `90s`, `2min`, `1h30min`, `100ms`; rozmiary: `4K`, `16M`, `1G`.

## Ścieżki

| Co | System | `--user` |
|---|---|---|
| gniazdo sterujące | `/run/zenit/control` | `$XDG_RUNTIME_DIR/zenit/control` |
| dziennik ulotny | `/run/log/zenit` | `$XDG_RUNTIME_DIR/zenit/log` |
| dziennik trwały (gdy katalog istnieje) | `/var/log/zenit` | `~/.local/state/zenit/log` |
| cgroup | `/sys/fs/cgroup/zenit.slice` | — |
| stan | `/var/lib/zenit` | `~/.local/state/zenit` |
| włączone jednostki | `/etc/zenit/system` | `~/.config/zenit/user` |

## Dziennik

Wpisy są liniami TSV (`czas_ms`, jednostka, pid, priorytet, identyfikator, wiadomość) w plikach `zenit.log[.N]`. zenitd
przechwytuje stdout/stderr usług oraz gniazdo `/dev/log` (programy używające `syslog(3)` trafiają do dziennika).
Rotacja następuje po przekroczeniu `LogMaxFileSize`, zachowywanych jest `LogKeepFiles` plików.

## Zgodność z systemd

Domyślnie zenitd czyta jednostki z katalogów systemd (`SystemdUnitCompat=yes`), więc istniejące pliki `.service`
z dystrybucji działają bez zmian. Pełna lista obsługiwanych dyrektyw: [COMPAT.md](COMPAT.md).

`CompatSdBooted=yes` tworzy `/run/systemd/system`. Włączaj tylko, jeśli program wymaga tej ścieżki **i** potrafi działać bez
D-Bus — zenitd nie zawiera `org.freedesktop.systemd1`, więc programy, które po wykryciu tego katalogu zaczynają mówić
D-Bus, nie znajdą rozmówcy.
