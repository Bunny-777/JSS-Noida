The cars, the auto-rickshaw and the Bullet are Sketchfab models under CC BY 4.0 (names and links in the main README).
Download one, then let Blender 4.5 make it light enough for a full car park, and put the measurements together:

    blender -b --factory-startup -P scripts/cars/real.py -- swift suzuki_swift.glb out
    python scripts/cars/info.py out public/cars

`real.py` keeps what can be seen from outside, turns faces outwards, takes the wheels off and writes three detail levels.
Copy `out/*.bin` to `public/cars`. The Honda City and the Punch use the wheels of the Swift. `auto.webp` is the picture that
comes with the auto-rickshaw, with its alpha channel set to 0.8 (the code for plastic).

The scooty is drawn from the measurements in `spec.py` by `shape.py` and `paint.py`. They also still draw simple versions of
the cars, so give them another folder than `public/cars`.
