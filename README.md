# Between the Wires · 电讯之间

An interactive 3D exhibition about Chinese telegraphy and journalism in Shanghai. At the 1872 code desk, a reader turns a Chinese character into four digits. At the 1919 newsroom, a reader follows a telegram onto the printed page of *Shen Bao* (《申报》). The two rooms show how the same technology was used 47 years apart.

**[Open the English exhibition on ModelScope](https://www.modelscope.cn/studios/ZMJJKK0110/between-the-wires?mode=full&app_path=%2F%3Flang%3Den)** · [Alternate exhibition link](https://between-the-wires-shanghai.lofty-bream-4837.chatgpt.site/?lang=en)

![The Shanghai street-corner exhibition, with the code desk and newsroom visible beneath the tiled roof](street-preview-en.webp)

## What to try

1. Drag to turn the model and lift the roof for a closer view of the two workrooms.
2. Choose **Look up the code for Ding**. Select **丁** in the 1872 codebook and check the four-digit entry **0002** against the [codebook scan](readers/assets/codebook-1872.jpg).
3. Choose **Find a telegram in the paper**. Open page 7 of the May 4, 1919 issue of *Shen Bao* and locate **電** in the [original newspaper scan](readers/assets/shenbao-n6.jpg).

The [source notes](history/SOURCES.md) identify the historical documents and explain how the exhibition reconstructs the workrooms and cable connections. The wire between the desks represents the continuity of a practice across two periods.

## Run locally

Download or clone this repository. From its root folder, with Python 3 installed, run this command:

```sh
python -m http.server 8000
```

On Windows, `py -3 -m http.server 8000` also works. Open `http://localhost:8000/?lang=en` in a browser with WebGL support. The source readers, scans, Three.js modules and downloadable models are included in the repository.
