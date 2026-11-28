#!/bin/bash

set -e

echo "Downloading Plus Jakarta Sans, Newsreader & JetBrains Mono font files..."

mkdir -p public/fonts
cd public/fonts
rm -f poppins-*.woff2

# Plus Jakarta Sans (400, 500, 600, 700, 800 + variable italic & latin-ext)
curl -sL -o plus-jakarta-sans-v12-latin-regular.woff2 "https://fonts.gstatic.com/s/plusjakartasans/v12/LDIbaomQNQcsA88c7O9yZ4KMCoOg4IA6-91aHEjcWuA_qU79TR_V.woff2"
curl -sL -o plus-jakarta-sans-v12-latin-500.woff2 "https://fonts.gstatic.com/s/plusjakartasans/v12/LDIbaomQNQcsA88c7O9yZ4KMCoOg4IA6-91aHEjcWuA_m079TR_V.woff2"
curl -sL -o plus-jakarta-sans-v12-latin-600.woff2 "https://fonts.gstatic.com/s/plusjakartasans/v12/LDIbaomQNQcsA88c7O9yZ4KMCoOg4IA6-91aHEjcWuA_d0n9TR_V.woff2"
curl -sL -o plus-jakarta-sans-v12-latin-700.woff2 "https://fonts.gstatic.com/s/plusjakartasans/v12/LDIbaomQNQcsA88c7O9yZ4KMCoOg4IA6-91aHEjcWuA_Tkn9TR_V.woff2"
curl -sL -o plus-jakarta-sans-v12-latin-800.woff2 "https://fonts.gstatic.com/s/plusjakartasans/v12/LDIbaomQNQcsA88c7O9yZ4KMCoOg4IA6-91aHEjcWuA_KUn9TR_V.woff2"
curl -sL -o plus-jakarta-sans-v12-latin-ext.woff2 "https://fonts.gstatic.com/s/plusjakartasans/v12/LDIoaomQNQcsA88c7O9yZ4KMCoOg4Ko40yygg_vbd-E.woff2"
curl -sL -o plus-jakarta-sans-v12-latin-italic.woff2 "https://fonts.gstatic.com/s/plusjakartasans/v12/LDIuaomQNQcsA88c7O9yZ4KMCoOg4Koz4y6qhNnZR-A.woff2"
curl -sL -o plus-jakarta-sans-v12-latin-ext-italic.woff2 "https://fonts.gstatic.com/s/plusjakartasans/v12/LDIuaomQNQcsA88c7O9yZ4KMCoOg4Koz4yCqhNnZR-AHYA.woff2"

# Newsreader variable optical-size editorial serif (normal 400-700 & italic 400-600)
curl -sL -o newsreader-v26-latin-variable.woff2 "https://fonts.gstatic.com/s/newsreader/v26/cY9AfjOCX1hbuyalUrK4397yjIJFJpc.woff2"
curl -sL -o newsreader-v26-latin-ext-variable.woff2 "https://fonts.gstatic.com/s/newsreader/v26/cY9AfjOCX1hbuyalUrK439DyjIJFJpeBZQ.woff2"
curl -sL -o newsreader-v26-latin-italic-variable.woff2 "https://fonts.gstatic.com/s/newsreader/v26/cY9CfjOCX1hbuyalUrK439vCjohCBJWxZA.woff2"
curl -sL -o newsreader-v26-latin-ext-italic-variable.woff2 "https://fonts.gstatic.com/s/newsreader/v26/cY9CfjOCX1hbuyalUrK439vCgIhCBJWxZCPp.woff2"

# JetBrains Mono (400, 500, 600, 700 + variable italic)
curl -sL -o jetbrains-mono-v24-latin-regular.woff2 "https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbY2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKxTOlOV.woff2"
curl -sL -o jetbrains-mono-v24-latin-500.woff2 "https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbY2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8-qxTOlOV.woff2"
curl -sL -o jetbrains-mono-v24-latin-600.woff2 "https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbY2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8FqtTOlOV.woff2"
curl -sL -o jetbrains-mono-v24-latin-700.woff2 "https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbY2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8L6tTOlOV.woff2"
curl -sL -o jetbrains-mono-v24-latin-italic.woff2 "https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbp2o-flEEny0FZhsfKu5WU4xD-IQ-PuZJJXxfpAO-LfjGbsVNLG7DGdF6OZ1PswAMgseyXFw.woff2"
curl -sL -o jetbrains-mono-v24-latin-ext-italic.woff2 "https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbp2o-flEEny0FZhsfKu5WU4xD-IQ-PuZJJXxfpAO-LfjGbsVNLG7DGdF6OZ1PszgMgseyXF_Gl.woff2"

# Static TTF fonts (400, 500, 700) for @react-pdf/renderer PDF generation
for w in Regular Medium Bold; do
  curl -sL -o "PlusJakartaSans-${w}.ttf" "https://cdn.jsdelivr.net/gh/tokotype/PlusJakartaSans@master/fonts/ttf/PlusJakartaSans-${w}.ttf"
  curl -sL -o "JetBrainsMono-${w}.ttf" "https://cdn.jsdelivr.net/gh/JetBrains/JetBrainsMono@v2.304/fonts/ttf/JetBrainsMono-${w}.ttf"
done

echo "Font files downloaded successfully to public/fonts/!"
