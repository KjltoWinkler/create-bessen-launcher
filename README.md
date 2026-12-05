<p align="center"><img src="./app/assets/images/SealCircle.png" width="150px" height="150px" alt="Create Bessen"></p>

<h1 align="center">Create Bessen Launcher</h1>

<p align="center">
  <a href="https://github.com/KjltoWinkler/create-bessen-launcher/actions"><img src="https://img.shields.io/github/actions/workflow/status/KjltoWinkler/create-bessen-launcher/build.yml?branch=master&style=for-the-badge" alt="Build Status"></a>
  <a href="https://github.com/KjltoWinkler/create-bessen-launcher/releases"><img src="https://img.shields.io/github/v/release/KjltoWinkler/create-bessen-launcher?style=for-the-badge" alt="Latest Release"></a>
</p>

<p align="center">Der offizielle Modpack-Launcher für unseren <strong>Create Bessen</strong> Server (Minecraft 1.21.1 · NeoForge 21.1.267).<br>Alle Mods, Configs, Resourcepacks und Updates werden automatisch verwaltet – einfach installieren, einloggen und losspielen.</p>

---

## Downloads

Lade dir einfach den passenden Installer für dein System unter **[GitHub Releases](https://github.com/KjltoWinkler/create-bessen-launcher/releases)** herunter:

| Plattform | Datei |
| --------- | ----- |
| **Windows (x64)** | `Create Bessen Launcher-setup-VERSION.exe` |
| **Linux (x64)** | `Create Bessen Launcher-setup-VERSION.AppImage` |
| **macOS (x64 / arm64)** | `Create Bessen Launcher-setup-VERSION-ARCH.dmg` |

> **Linux-Hinweis:** Nach dem Download die `.AppImage`-Datei einmal ausführbar machen (`chmod +x *.AppImage`) und direkt starten.

---

## Features

* **Automatische Modpack-Updates:** Neue Mods, Configs und Resourcepacks werden beim Start automatisch heruntergeladen und synchronisiert.
* **Microsoft-Login:** Sicherer OAuth-Login direkt über Microsoft (unterstützt auch mehrere Accounts).
* **Automatische Java-Verwaltung:** Falls kein passendes Java 21 installiert ist, richtet der Launcher es automatisch ein.
* **Integrierte Server-News & Status:** Server-Ankündigungen und Live-Spielerzahl direkt auf dem Startbildschirm.
* **Launcher Auto-Updater:** Neue Launcher-Versionen werden automatisch über GitHub Releases eingespielt.

---

## Entwicklung (lokal starten & bauen)

Voraussetzung: **Node.js 22+**

```bash
npm install
npm start
```

Installer bauen:

```bash
npm run dist:win     # Windows (.exe)
npm run dist:linux   # Linux (.AppImage)
npm run dist:mac     # macOS (.dmg)
```

---

## Credits

Basiert auf dem Open-Source-Projekt [HeliosLauncher](https://github.com/dscalzi/HeliosLauncher) von Daniel Scalzi.
