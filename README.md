<img src="assets/icon.svg" width="64" height="64" alt="">

# Eamons Project

Eamon’s Cipher Lab lets you explore three cryptography lessons offline. Change a number and step through the arithmetic on both sides of a public channel.

- **Diffie–Hellman** shows how Alice and Bob agree on a number.
- **RSA** shows how Alice sends a number that Bob can recover.
- **Elliptic curve cryptography (ECC)** lets you draw a chord or tangent, then switch to a finite field to add points and follow an elliptic curve Diffie–Hellman (ECDH) exchange.

## Run on Windows

1. [Download EamonsCipherLab.exe](https://github.com/wells1225/eamons-project/releases/latest/download/EamonsCipherLab.exe) for Windows 10 or 11.
2. Open the downloaded file. The launcher is unsigned, so Windows may show a warning. If you prefer to use the source files, follow the browser instructions below.
3. In your browser, select **Play** or choose a step in **Math explorer**. See the [lesson guide](USAGE.md) for examples.

If you have version 1.0.0, download the new executable to get ECC. The executable includes the entire lab. Each launch puts a fresh copy under `%LOCALAPPDATA%\EamonsCipherLab` and opens its local `index.html` in your default browser. The lab works offline without a server or installer. After you close the lab tabs, you can delete the extracted copies.

## Open in a browser on any platform

Download the repository with **Code** > **Download ZIP** and extract the archive. Open `index.html` in a modern browser with JavaScript enabled. Keep the extracted files together.

Use only invented classroom numbers. The lab shows private values and uses tiny textbook examples. It cannot protect real messages.

## Run the tests

Use a current Node.js release with Firefox and `geckodriver` on your path. The browser test opens a local copy with networking disabled.

```sh
node --test --test-concurrency=2 tests/*.test.js
```

## Build and verify the Windows executable

On 64-bit Windows 10 or 11 with .NET Framework 4.x, open Windows PowerShell in the extracted repository. Run the [build script](windows/build.ps1) to compile the [launcher](windows/Launcher.cs) with the Framework compiler.

```powershell
.\windows\build.ps1 -Verify
```

This creates `dist\EamonsCipherLab.exe`. The `-Verify` option runs the executable with `--smoke-test` and compares the SHA-256 hash of each extracted file with its source. To extract the lab again and print the page path without opening a browser, run the following command.

```powershell
.\dist\EamonsCipherLab.exe --smoke-test | Out-String
```

Created in [T3 Code](https://t3.codes).
