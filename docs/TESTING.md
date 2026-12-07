# Testy i weryfikacja

| Warstwa | Polecenie | Co sprawdza |
|---|---|---|
| Logika (bez roota, bez jądra) | `ZSC0=/ścieżka/do/zsc0 scripts/test.sh` | parsery, graf, silnik zadań, maszyna stanów usług, sockety, timery, dziennik, ctl, `verify` — w interpreterze stage0 z fałszywym `Sys` |
| Zgodność z natywnym Z# | `ZSHARP_HOME=/ścieżka/do/Z-Sharp scripts/native-check.sh` | linker i `ir.lower` bez problemów poza samym `extern` |
| Prawdziwa libc/jądro | `ZENITD=… scripts/live-test.sh` | 12 sprawdzeń w trybie `--user`: start/stop/restart, rlimity, start-limit, oneshot, journalctl, aktywacja gniazdem, timer |
| PID 1 w VM | `scripts/vm/run.sh reboot` / `poweroff` | zenitd jako PID 1 w QEMU: cgroup v2, `Type=notify`, forking, zombie, `reboot(2)`, poweroff — 23 sprawdzenia |
| Strona dokumentacji | `cd website && npm test` | router, kolorowanie składni, Markdown, spójność dokumentacji z kodem |

## Zestawy testów logiki

| Plik | Zakres |
|---|---|
| `tests/t_util.zsharp` | funkcje pomocnicze, `expandVars`, czas, nazwy jednostek |
| `tests/t_core.zsharp` | INI, jednostki, graf, kalendarz |
| `tests/t_exec.zsharp` | specyfikacja wykonania, cgroup |
| `tests/t_manager.zsharp` | silnik zadań, protokół sterowania |
| `tests/t_more.zsharp` | ctl offline/online, aplety zgodności, config, dziennik |
| `tests/t_units.zsharp` | jednostki domyślne z `data/units`, plany startu, rozruch w kontenerze |
| `tests/t_cycle.zsharp` | cykle porządku nie zawieszają zadań; odpowiedź `start` dociera do klienta |
| `tests/t_verify.zsharp` | `zenitctl verify` — błędy i uwagi dla usług, gniazd i timerów |

Każdy test drukuje `ok …` lub `FAIL …`; `scripts/test.sh` sumuje asercje i kończy się niezerowym kodem przy porażce.

## Fałszywy Sys

Cała logika zależy od obiektu `$sys`. `tests/fake/sys.zsharp` ma ten sam interfejs co `src/sys.zsharp`, ale działa na
wirtualnych plikach, procesach i czasie. Wybiera go zmienna `ZS_WORKSPACE=tests/fake` ustawiana przez `scripts/test.sh`.
Warstwa `src/sys.zsharp` (prawdziwa libc) nie ma testów jednostkowych — pokrywają ją testy na żywo i VM.

## Status weryfikacji

Szczegółowa tabela: [EXTERN.md](EXTERN.md#status-weryfikacji-uczciwie).
