# Polecenia

Jedna binarka, wiele apletów. Aplet wybiera nazwa wywołania (`argv[0]`) lub `zenitd --applet=NAZWA ...`.

| Aplet | Nazwy |
|---|---|
| demon | `zenitd`, `init` |
| sterowanie | `zenitctl`, `systemctl` |
| dziennik | `journalctl` |
| zamykanie | `reboot`, `poweroff`, `halt`, `shutdown`, `telinit` |
| powiadomienia | `zenit-notify`, `systemd-notify` |

Klient rozmawia z demonem przez gniazdo `/run/zenit/control` (w trybie `--user`: `$XDG_RUNTIME_DIR/zenit/control`).

## zenitctl

### Cykl życia

```sh
zenitctl start|stop|restart|reload|try-restart|reload-or-restart UNIT...
zenitctl kill [--signal=SIG] [--kill-whom=main|all] UNIT
zenitctl reset-failed [UNIT...]
```

`--no-block` zwraca od razu, bez czekania na zakończenie zadania.

### Informacje

```sh
zenitctl status [UNIT...] [-n N]       # bez argumentów: ogólny stan systemu
zenitctl show UNIT [-p WŁAŚCIWOŚĆ[,..]] [--value]
zenitctl is-active|is-failed UNIT...
zenitctl list-units [-a] [-t TYP] [--state=S] [--failed]
zenitctl list-jobs | list-timers | list-sockets
zenitctl list-dependencies [UNIT] [--reverse]
zenitctl cat UNIT...                    # plik + drop-iny
zenitctl analyze [time|blame|verify]
zenitctl is-system-running              # running | degraded | starting | offline
```

Kody wyjścia `status`: 0 aktywna, 3 nieaktywna/nieudana, 4 nie znaleziono. `is-active`: 0 gdy aktywna, 3 w przeciwnym razie.

### Pliki jednostek (działają offline)

```sh
zenitctl enable [--now] [--no-reload] UNIT...
zenitctl disable [--now] UNIT...
zenitctl mask|unmask UNIT...
zenitctl is-enabled UNIT...             # enabled | disabled | static | alias | masked
zenitctl list-unit-files [-t TYP] [--state=S]
zenitctl get-default | set-default CEL
```

### Cele i zasilanie

```sh
zenitctl isolate rescue.target          # skróty: default | rescue | emergency
zenitctl daemon-reload                  # (daemon-reexec działa tak samo)
zenitctl poweroff | reboot | halt | kexec
```

### Środowisko menedżera

```sh
zenitctl show-environment
zenitctl set-environment KLUCZ=WARTOŚĆ...
zenitctl unset-environment KLUCZ...
```

### verify

`zenitctl verify UNIT...` (oraz `zenitctl analyze verify UNIT...`) sprawdza pliki jednostek **bez uruchomionego demona**.
Czyta je tak, jak zrobiłby to zenitd (z drop-inami i specyfikatorami), i zgłasza:

| Poziom | Przykłady |
|---|---|
| **błąd** | brak pliku jednostki; błąd ładowania; `Requires=`/`Requisite=`/`BindsTo=` wskazuje nieistniejącą jednostkę; nieznany `Type=`; brak `ExecStart=` przy jawnym typie innym niż `oneshot`; wiele `ExecStart=` poza `oneshot`; względna ścieżka programu; `.socket` bez `ListenStream=`/`ListenDatagram=` lub z `Accept=yes`; `.timer` bez żadnego wyzwalacza |
| uwaga | nieznana dyrektywa (literówka); `Wants=`/`PartOf=`/`Conflicts=`/`OnFailure=` na brakującą jednostkę; brak pliku programu (chyba że `ExecStart=-…`); `Type=forking` bez `PIDFile=`; jednostka zamaskowana |

Kod wyjścia: `0` gdy brak błędów (uwagi są dozwolone), `1` gdy znaleziono przynajmniej jeden błąd. `-q` ukrywa uwagi.
Dobrze nadaje się do CI i do budowy obrazów:

```sh
zenitctl verify nginx.service backup.timer && echo OK
```

### Opcje

`--user`, `--system`, `--no-block`, `--now`, `--no-reload`, `-a/--all`, `-t/--type=`, `--state=`, `--failed`, `-p/--property=`,
`--value`, `-n/--lines=`, `-s/--signal=`, `--kill-whom=`, `-q/--quiet`, `--no-legend`, `--reverse`, `-f/--force`.
Ignorowane dla zgodności: `--no-pager`, `--no-ask-password`, `--plain`, `--no-wall`, `--runtime`, `--no-warn`, `--wait`.

Nieobsługiwane: `suspend`, `hibernate`, `hybrid-sleep`, `edit`, `preset`, `link`, `revert`.

## journalctl

```sh
journalctl -u nginx -n 50          # ostatnie 50 wpisów jednostki
journalctl -f                      # śledzenie
journalctl -b -p err               # od rozruchu, priorytet err i wyżej
journalctl -g 'timeout' -S -1h     # wzorzec, od godziny wstecz
journalctl -o json                 # short (domyślnie) | cat | json
```

Opcje: `-u -n -f -b -r -k -p -o -g -S/--since`, `--user`, `--system`. Dziennik czyta pliki bezpośrednio, więc działa bez demona.
`--since` przyjmuje `YYYY-MM-DD[ HH:MM[:SS]]`, `today`, `yesterday`, `-5min`, `-2h`.

## shutdown, reboot, poweroff, halt, telinit

```sh
shutdown -r now | +5 | 22:30       # -r restart, -h/-P wyłącz, -H zatrzymaj
reboot | poweroff | halt
telinit 0|6|1|S|2|3|4|5|q
```

`telinit`: 0 poweroff, 6 reboot, 1/S rescue, 2–4 multi-user, 5 graphical, q przeładowanie. Opóźnione `shutdown` bez możliwości
anulowania (poza zakresem).

## zenit-notify / systemd-notify

```sh
systemd-notify --ready --status="Gotowe"
systemd-notify --pid=1234 MAINPID=1234
systemd-notify --reloading | --stopping | --booted
```

zenitd tworzy gniazdo `NOTIFY_SOCKET` dla usług z `Type=notify`, z `NotifyAccess=` albo z `WatchdogSec=`.
Obsługiwane pola: `READY`, `STATUS`, `MAINPID`, `WATCHDOG`, `RELOADING`.
