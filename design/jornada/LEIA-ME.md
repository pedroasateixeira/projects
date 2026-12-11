# Jornada do usuário: Galeria de Bolso

16 telas de 390 × 844, na ordem da jornada, seguindo o Manual da marca v1.0 (Verde Museu, Bege Exposição, Vinho Galeria, Sálvia, Dourado Antigo; Cormorant Garamond e Manrope; logotipo oficial; barra inferior com Hoje, Épocas, Artistas, Acervo e Favoritas).

- `jornada-quadro.png` / `jornada-quadro.svg`: todas as telas num quadro só, com setas.
- `telas/*.svg` e `telas/*.png`: uma tela por arquivo (PNG em 2x).
- `build.py`: gera tudo a partir de `assets/` (`python3 build.py`). Para mudar um texto ou uma cor, edite o script.

## Como abrir no Figma
1. Instale as fontes Cormorant Garamond e Manrope (Google Fonts), senão o Figma troca por outra.
2. Arraste `jornada-quadro.svg` (ou os SVGs de `telas/`) para dentro de um arquivo do Figma. Os textos continuam editáveis.
3. Os SVGs são desenhos, não componentes. Para virar sistema de design, crie componentes (barra inferior, cartão, botão) a partir deles.

## Observações
- As obras são "estudos de cor" gerados pelo próprio app, como placeholders neutros (o manual pede isso na falta de imagem verificada). Troque pelas reproduções, com crédito e licença.
- O logotipo veio do PDF do manual (imagem com transparência, 687 × 608 px). Para a versão final, use o arquivo vetorial mestre.
- Tela 14: a prévia do story é a imagem real gerada pelo app.
