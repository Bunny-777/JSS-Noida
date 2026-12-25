# Recorded movements

The 40 clips come from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (MIT, `Assets/Animations`).

1. `blender -b --python dump.py -- <folder with .fbx> <out> 0 1` reads the joints of every clip.
2. `python fit.py <out> ../../public/people/people.json ../../public/people` fits them to our skeleton and writes `motion.bin` and `motion.json`.
