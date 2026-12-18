# Balcão

Site e marca da Balcão: marca, perfil no Google, site e atendente com IA no WhatsApp para negócios de bairro.

- `index.html`: o site, em um arquivo só, sem build. Tem a demonstração do atendente por ramo, os planos, o diagnóstico grátis e as perguntas comuns.
- `favicon.svg` e `og.png`: ícone da aba e imagem que aparece quando o link é compartilhado.
- `marca/`: logo em vetor (`logo.svg`, `logo-negativo.svg`, `icone.svg`, `simbolo-negativo.svg`), logo em PNG, avatar para WhatsApp e Instagram (`avatar.png`), cartão de visita 9 × 5 cm em 300 dpi (`cartao-frente.png`, `cartao-verso.png`) e três posts de lançamento em 1080 × 1350 (`post-1.png` a `post-3.png`).

## Antes de divulgar

Coloque o número de WhatsApp da Balcão na linha `const WHATS = "";` do `index.html`, só com números, começando por 55 e o DDD (exemplo: `5511999999999`). Enquanto estiver vazio, os botões abrem o WhatsApp sem destinatário.

O QR code do verso do cartão aponta para `https://pedroasateixeira.github.io/projects/balcao/`, que funciona quando o site estiver publicado.

## Cores e fonte

Azul `#2342E5`, Tomate `#FF5A36` (com texto escuro), Tinta `#0E1433` e Céu `#EEF1FF`. Fonte Archivo (Google Fonts), títulos em ExtraBold e largura expandida.
