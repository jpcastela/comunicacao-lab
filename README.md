# ProsthoPlan

Aplicação web para planear casos de reabilitação oral com o técnico de prótese: organiza as fotografias do protocolo, deteta automaticamente a linha bipupilar e a linha média facial, guia a marcação dos pontos dentários, propõe os critérios a modificar com referências da literatura e exporta a comunicação para PowerPoint.

**Privacidade:** a app corre inteiramente no navegador. As fotografias e os casos são processados e guardados apenas no dispositivo de quem a usa; este repositório contém só o código da aplicação, sem dados de pacientes.

## Publicar com GitHub Pages
Settings → Pages → Source: «Deploy from a branch» → Branch: `main`, pasta `/ (root)` → Save. Ao fim de 1–2 minutos a app fica disponível em `https://<utilizador>.github.io/<repositório>/`.

## Bibliotecas incluídas
- [PptxGenJS](https://github.com/gitbrent/PptxGenJS) 3.12.0 (MIT) — exportação PowerPoint
- [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans) (SIL Open Font License 1.1) — letra da app, embutida nos PDF exportados
- [pdf-lib](https://github.com/Hopding/pdf-lib) 1.17.1 (MIT) — reestrutura o PDF exportado
- [MediaPipe Tasks Vision](https://github.com/google-ai-edge/mediapipe) 0.10.14 e modelo Face Landmarker (Apache 2.0) — deteção facial
