# Szybki start

Ten dokument prowadzi od zera do działającej usługi nadzorowanej przez zenitd.

## Wymagania

- Kompilator Z# (`z#`, `zsc`) — do zbudowania binarki. Samo uruchomienie nie wymaga niczego poza libc (glibc lub musl).
- Linux z cgroup v2 (dla pełnej funkcjonalności zasobów). W kontenerze i w trybie `--user` cgroupy są opcjonalne.

## Budowanie

```sh
z# build --release          # target/release/zenitd (wejście: src/main.zsharp)
```

Binarka standalone (pakiet `.zbc` + runtime):

```sh
zsc build src/main.zsharp --emit zbc -o zenitd.zbc
zsc0 bundle zenitd.zbc -o zenitd
```

## Instalacja

```sh
DESTDIR=/tmp/rootfs PREFIX=/usr scripts/install.sh            # pełna: z apletami zgodności (systemctl, journalctl...)
DESTDIR=/tmp/rootfs scripts/install.sh --no-compat            # bez symlinków zgodności
DESTDIR=/tmp/rootfs scripts/install.sh --no-build             # użyj istniejącej binarki
```

Skrypt instaluje binarkę do `$PREFIX/lib/zenit/zenitd`, jednostki domyślne do `$PREFIX/lib/zenit/system/`, przykłady do
`$PREFIX/share/zenit/examples/`, domyślny `zenit.conf` (tylko gdy go nie ma) oraz symlinki: `/sbin/init`, `/sbin/zenitd`,
`zenitctl`, `zenit-notify` i — bez `--no-compat` — `systemctl`, `journalctl`, `systemd-notify`, `reboot`, `poweroff`,
`halt`, `shutdown`, `telinit`. Włącza też `getty@tty1` i ustawia `multi-user.target` jako cel domyślny.

## Uruchomienie

| Tryb | Jak | Uwagi |
|---|---|---|
| System (PID 1) | parametr jądra `init=/sbin/init` | montuje `/proc /sys /dev /run`, cgroup2, ustawia hostname i machine-id |
| Kontener | `zenitd` jako PID 1 kontenera | wykrywany po `container=`, `/.dockerenv`, `/run/.containerenv`; bez mountów, kończy się kodem wyjścia zamiast `reboot(2)` |
| Użytkownik | `zenitd --user` | menedżer sesji; jednostki z `~/.config/zenit/user`, gniazdo w `$XDG_RUNTIME_DIR/zenit` |

Wypróbowanie bez roota, w trybie użytkownika:

```sh
mkdir -p ~/.config/zenit/user
cp data/examples/hello.service ~/.config/zenit/user/
zenitd --user &
zenitctl --user start hello
zenitctl --user status hello
```

## Pierwsza usługa

Plik `/etc/zenit/system/hello.service`:

```ini
[Unit]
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
MemoryMax=256M

[Install]
WantedBy=multi-user.target
```

Sprawdź plik bez uruchamiania demona, włącz i uruchom:

```sh
zenitctl verify hello          # kontrola offline (zob. docs/CLI.md)
zenitctl enable --now hello    # symlink w multi-user.target.wants + start
zenitctl status hello
journalctl -u hello -f
```

`enable` działa także offline (np. w `chroot` przy budowie obrazu) — tworzy tylko symlinki.

## Parametry jądra

| Parametr | Skutek |
|---|---|
| `zenit.unit=CEL`, `systemd.unit=CEL` | uruchom podany cel zamiast domyślnego |
| `single`, `s`, `S`, `1`, `rescue` | `rescue.target` |
| `emergency` | `emergency.target` |
| `3` | `multi-user.target` |
| `5` | `graphical.target` |

Kolejność wyboru celu: parametr jądra → `DefaultTarget=` w `zenit.conf` → symlink `default.target` → `multi-user.target`.
