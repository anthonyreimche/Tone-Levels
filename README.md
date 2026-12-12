# Tone Levels for Safelight

Classic Levels as a Develop panel. Pick a channel (Value, Red, Green or
Blue), set its black, grey and white input points over the image's histogram
and its output range, and let Auto Input Levels or the eyedroppers do it for
you.

- **Input Levels:** the histogram of the image before Levels, with Lin / Log
  in the section's header for its scale, the input bar previewing the
  mapping, and black, grey and white handles. The grey handle is gamma,
  placed and rounded as the classic Levels tool does.
- **Reset:** beside the channel, resets that channel's levels.
- **Output Levels:** the range the input maps onto. The handles may cross,
  which inverts the channel.
- **Clamp input / Clamp output:** clip to 0–255 before or after the output
  mapping. On photos with the current processing, the values Levels hands on
  can go beyond white or below black. Clamp output keeps them in range for
  whatever comes after Levels (the final image is always clipped to white),
  for example when a colour channel pushed past white is mapped again by
  Value.
- **Perceptual / Linear:** work on the display-encoded values (the default)
  or on linear light.
- **Auto:** the Auto button at the top of the panel runs Auto Input Levels,
  which stretches red, green and blue separately and resets Value. Because
  each channel is stretched on its own, it can shift the colour of greys:
  a photo whose channels span different ranges can come out with a cast.
- **All Channels:** the black, grey and white eyedroppers set those points per
  channel from a 5×5 patch of the image before any Levels. The eyedroppers
  sample the view you are looking at (so they follow zoom), while the
  histogram and Auto measure the whole photo. Arming one turns off the Crop
  tool or any other canvas tool or picker that is active, as the White
  Balance picker does, and Esc cancels it. The black and white pickers under
  the input fields act on the selected channel only.
- **In masks:** add Tone Levels to a mask from the Masking panel's Adjust tab
  to apply a second set of levels inside that mask only. The mask's Levels
  have the same controls as the panel's except the histogram and its scale
  switch, Auto and the eyedroppers, which belong to the whole photo. It needs
  the current processing: on a photo edited in an earlier Safelight, use
  Update processing first.

Each colour channel runs first, then Value, which applies the same curve to
all three channels. The numbers show the 0–255 scale. A typed number, or one
stepped with the arrow keys, applies when you press Enter or leave the field;
Esc puts back the value you started from instead.

## Behaviour notes

- The grey eyedropper measures its target lightness in the same encoding as
  the picked value.
- Eyedroppers average a 5×5 patch (Safelight's white-balance picker rule)
  instead of one pixel.
- The histogram, Auto Input Levels and the eyedroppers see the photo with
  every Levels switched off: the panel's and those of any mask that carries
  its own. The histogram and Auto measure the whole photo, rendered small, so
  tools that run after Levels (Vignette, Grain) are in it and values above
  white land in the top bin. A panel bypassed with its preview eye, or the
  crop tool's widened view, is not reflected.
- The histogram is built from an 8-bit frame. In Linear mode each 8-bit
  value's count is shared over the linear bins it stands for, so the
  highlights show no gaps the 8-bit steps would leave.
- On photos with the current processing, the black and white input points
  may sit below 0 or above 255, so an eyedropper on a highlight brighter than
  white keeps its value and maps it to white. Type such a value into the
  field or pick it; the input bar and histogram then widen to show it. Photos
  edited in an earlier Safelight keep the 0–255 range.
- No Alpha channel, no "Edit these Settings as Curves", no levels files from
  other programs: Safelight presets carry Tone Levels' settings.

## Languages

From 1.3.0, on Safelight 3.2.11 or newer, the panel follows Safelight's language: English, French, German, Simplified Chinese and Traditional Chinese. The translations are in `locales/`, keyed by the English text. Undo's step names stay in English, because they are saved with the edit.

## Development

```bash
npm install
npm test               # vitest: the maths against the upstream C reference, the panel, the stage contract
npm run typecheck
npm run test:gpu       # the stage in a SafeLight checkout's WebGL rig (SAFELIGHT_CORE=…)
npm run test:reference # regenerate test/reference/vectors.json (needs gcc)
npm run build          # dist/index.js, the file Safelight loads
```

## Credits and licence

Tone Levels ports GIMP's Levels tool (Colors ▸ Levels). Its grey eyedropper
measures the target lightness in the picked value's encoding, as GIMP 2.10
did; GIMP 3 measures it in linear light even in Perceptual mode, which
darkens a neutral grey pick.

GPL-3.0-or-later. The maths is ported from GIMP, Copyright (C) 1995 Spencer
Kimball and Peter Mattis and the GIMP authors (levels: Copyright (C) 2007
Michael Natterer), GPL-3.0-or-later.
