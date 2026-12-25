# Lecture videos

Put the video for Lecture Hall 134 here as `fgh-134.mp4` (H.264 video, AAC sound). A `.webm` works too: change `video` in
`shared/lectures.ts`. Until the file is here the hall shows a waiting slide.

- 16:9, 1280 x 720 is plenty for the size of the screen. Another shape needs `aspect` changed in `shared/lectures.ts`.
- The file is only downloaded by somebody who sits down in the hall, so it is not part of the game's first download. GitHub refuses
  files over 100 MB. About 1.5 Mbit/s keeps ten minutes near 110 MB, so use a lower rate or a shorter lecture, or keep the file
  elsewhere and ask for that to be built.
- For an `.mp4`, move the index to the front so it starts at once: `ffmpeg -i in.mp4 -c copy -movflags +faststart fgh-134.mp4`.
- The repository is public. Only add a lecture whose speaker agreed to it.
