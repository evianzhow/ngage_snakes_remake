# Run Nokia Snakes (2005) in EKA2L1

Use this guide to play the original N-Gage game alongside the [field observations](../README.md#field-observations). Snakes runs natively on Symbian Series 60 v1. A Java ME emulator will report a missing MIDlet manifest if you give it the game archive. To run **Snakes 3D Remake** in a browser, see [Development](../README.md#development).

The initial Linux smoke test reached **Initial** using EKA2L1 build `master-847a4d6b3`, a Nokia N-Gage RH-29 ROM and Snakes v0.2.1.9. Subsequent gameplay analysis used two local emulator sessions through Levels 4 and 8 and a separate recording reaching the opening of Level 12. See [recordings and measurements](research/README.md) for their scope. No emulator, ROM, game archive or recording is included here.

These steps describe the tested setup. Package names, menu labels and system library requirements can vary by build.

## 1. Install EKA2L1

Download the desktop package for your platform from [EKA2L1 releases](https://github.com/EKA2L1/EKA2L1/releases/tag/continous). The release is updated in place, so filenames and menu wording may change.

- **Linux x86-64** — Save the AppImage in a writable folder. In a terminal in that folder, run the commands below from a graphical desktop.
- **Windows x86-64** — Extract the entire Windows ZIP to a writable folder and open `eka2l1_qt.exe`. Keep its supporting files together.
- **macOS on Apple silicon** — Open the arm64 disk image, copy EKA2L1 to Applications and open it.

```sh
chmod +x EKA2L1-Linux-x86_64.AppImage
./EKA2L1-Linux-x86_64.AppImage
```

## 2. Add the phone once

1. Prepare a ROM from your original N-Gage. The [EKA2L1 N-Gage guide](https://eka2l1.github.io/quickstart/ngage/) explains how to dump it to an MMC card. Copy the ROM to your computer and name it `SYM.ROM`.
2. Accept the first-run device prompt or choose **File → Install → Device**.
3. Select **Device dump** (ROM + RPKG). Browse to `SYM.ROM` and click **Install**. The RH-29 used here required only the ROM. If the emulator asks for an RPKG, check the phone model and dump against the [device installation guide](https://eka2l1.github.io/quickstart/basic/installdevice/).
4. Wait for installation to finish. Make the N-Gage the active device if several phones are installed. The status bar in the Linux test read `G 04.10 Game Developer SW Variant (RH-29)`. The version text can vary by ROM.

## 3. Mount the game and start playing

Extract your copy of the Snakes game card into a folder called `Snakes-card`. Keep the complete directory tree. These are the two application folders to look for in v0.2.1.9.

```text
Snakes-card/                ← select this folder
└── system/
    └── apps/
        ├── 6r45/
        │   ├── 6r45.app
        │   └── game.id
        └── 6r45_1/
            ├── 6r45_1.app
            └── 6r45-zz01.pak
```

1. Choose **File → Mount game card dump → Folder**. Select the **parent of `system`**. EKA2L1 uses that folder as the phone's memory card, drive `E:`. Leave the files in both application folders intact, including the embedded `.sis` file.
2. Open **Snakes** in the application list. Wait for the Nokia N-Gage splash screen, then choose single-player and start **Initial**.
3. With the default desktop bindings, use the arrow keys to navigate, **Enter** to select, and **F1** and **F2** for the left and right phone softkeys. Click inside the game window if it has lost keyboard focus.
4. Look for the monochrome grid and the **Level 1 “Initial”** overlay. As the grid turns colorful, use **←** and **→** to steer. A star ahead and a green pickup to the left are useful landmarks for comparing the opening scene.

## Launch directly on Linux

After installing the phone, close the emulator. Put `Snakes-card` beside the AppImage and run these commands from that directory. The first command lists the installed phone codes. Use the code it reports for your N-Gage.

```sh
./EKA2L1-Linux-x86_64.AppImage --listdevices
./EKA2L1-Linux-x86_64.AppImage --device RH-29 --mount "$PWD/Snakes-card" --runng
```

If the N-Gage is already active, you can omit `--device RH-29`. The Linux test used `--mount` with an absolute folder path followed by `--runng`, which launches the single N-Gage title on the mounted card. Keep one game per folder.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| No device available | Install the phone ROM in step 2. The game archive only supplies the memory card. |
| Snakes is missing from the application list | Check that `system/apps` is directly inside the mounted folder. Some ZIP tools create an extra directory. Check that both `6r45` and `6r45_1` were extracted. |
| Linux reports a FUSE error | Run `./EKA2L1-Linux-x86_64.AppImage --appimage-extract` and use `./squashfs-root/AppRun` in place of the AppImage. |
| Qt cannot connect to a display | Start from a graphical session with X11 or XWayland available. The tested build ships the Qt `xcb` plugin. |
| The window is blank with a graphics driver error | On Linux with Mesa, try prefixing the launch command with `LIBGL_ALWAYS_SOFTWARE=1`. |

### Linux library mismatch in the tested build

The tested AppImage required `GLIBC_2.43` on a Debian 13 host with glibc 2.41. If you see this error, the simplest option is a compatible emulator build or a newer Linux environment. Extracting the AppImage alone does not supply glibc.

For reproducibility, the Linux test used a private copy of Debian's amd64 `libc6` package (version `2.44-7`) for this process only. To follow that approach, obtain the compatible package from Debian, save it as `libc6.deb` beside the AppImage and run the following in Bash. This leaves the host's system libraries untouched.

```bash
./EKA2L1-Linux-x86_64.AppImage --appimage-extract
dpkg-deb -x libc6.deb deps
run_eka2l1() {
  local lib="$PWD/deps/usr/lib/x86_64-linux-gnu"
  local app="$PWD/squashfs-root"
  QT_PLUGIN_PATH="$app/usr/plugins" LIBGL_ALWAYS_SOFTWARE=1 \
    "$lib/ld-linux-x86-64.so.2" --library-path "$lib:$app/usr/lib" \
    "$app/AppRun" "$@"
}
run_eka2l1
```

Use the window to install the phone as in step 2, then close it. In the same Bash session and directory, run `run_eka2l1 --mount "$PWD/Snakes-card" --runng`.
