#!/usr/bin/env python3
"""
Recorta as peças do avatar anime a partir das imagens geradas por IA (kit: docs/AVATAR_ANIME.md).

Entrada: uma pasta com `base.png` (a personagem base, fundo verde) e uma imagem por peça, cada uma
gerada EDITANDO a base (mesma pose e enquadramento). O nome do arquivo diz o encaixe e o id:
`hair_curly.png`, `top_hoodie.png`, `acc_laurel.png`, `skin_04.png`...

Para cada peça: alinha a imagem com a base (a IA às vezes desloca alguns pixels), tira o fundo
verde, compara com a base e guarda só o que mudou — a peça — como camada transparente. `skin_*` e a
própria base viram a camada do corpo inteiro (sem diferença). Saída: `public/avatar/anime/v1/`,
WebP com transparência, todas no mesmo quadro, mais `manifest.json` (encaixe, id, se tinge).

Uso: python3 scripts/avatar-anime/recortar.py <pasta-das-imagens> [--saida public/avatar/anime/v1]
Precisa de Pillow e numpy. Não edite as camadas geradas à mão: refaça a imagem e rode de novo.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# Quadro final de todas as camadas (proporção 1:2, a mesma do guia de pose).
FRAME = (512, 1024)

# Prefixo do arquivo → encaixe do avatar. A ordem aqui não é a ordem das camadas (essa fica no site).
SLOT_PREFIXES = {
    "skin": "skin_tone",
    "hair": "hair_style",
    "beard": "facial_hair",
    "top": "top",
    "bottom": "bottom",
    "shoes": "shoes",
    "cape": "cape",
    "acc": "accessory",
}

# Encaixes gerados em cinza neutro que o site tinge com a cor escolhida pelo membro.
TINTED_SLOTS = {"hair_style", "facial_hair", "top", "bottom", "cape"}
# Acessórios em cinza que também tingem (os outros têm cor própria: dourado, lentes escuras...).
TINTED_ACCESSORIES = {"cap", "beanie"}

NAME_RE = re.compile(r"^(?P<prefix>[a-z]+)_(?P<id>[a-z0-9_]+)$")


@dataclass(frozen=True)
class Piece:
    slot: str
    id: str
    tinted: bool


def parse_piece_name(stem: str) -> Piece | None:
    """`hair_curly` → Piece("hair_style", "curly", True). Nome fora do padrão → None."""
    match = NAME_RE.match(stem)
    if not match or match["prefix"] not in SLOT_PREFIXES:
        return None
    slot = SLOT_PREFIXES[match["prefix"]]
    piece_id = match["id"]
    tinted = slot in TINTED_SLOTS or (slot == "accessory" and piece_id in TINTED_ACCESSORIES)
    return Piece(slot, piece_id, tinted)


def load_rgb(path: Path) -> np.ndarray:
    """Abre a imagem no quadro padrão (ajusta o tamanho se a IA entregou outro), como float 0..1."""
    image = Image.open(path).convert("RGB")
    if image.size != FRAME:
        image = image.resize(FRAME, Image.LANCZOS)
    return np.asarray(image, dtype=np.float32) / 255.0


def green_alpha(rgb: np.ndarray) -> np.ndarray:
    """Opacidade 0..1 a partir do fundo verde: quanto mais o verde domina, mais transparente."""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    dominance = g - np.maximum(r, b)
    # Verde puro (dominância alta) = fundo; abaixo de 0,15 = personagem; entre os dois, borda suave.
    alpha = 1.0 - np.clip((dominance - 0.15) / 0.25, 0.0, 1.0)
    return alpha.astype(np.float32)


def despill(rgb: np.ndarray, alpha: np.ndarray, reach: int = 3) -> np.ndarray:
    """
    Tira o reflexo verde perto da borda do recorte: ali o verde não passa da média de vermelho e
    azul. Longe da borda nada muda (uma peça verde de verdade continua verde).
    """
    near_edge = np.asarray(
        Image.fromarray(((alpha < 0.999) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(reach * 2 + 1))
    ) > 127
    out = rgb.copy()
    limit = (rgb[..., 0] + rgb[..., 2]) / 2.0 + 0.04
    out[..., 1] = np.where(near_edge, np.minimum(rgb[..., 1], limit), rgb[..., 1])
    return out


def estimate_shift(reference: np.ndarray, moved: np.ndarray) -> tuple[int, int]:
    """
    Deslocamento (dy, dx) que leva `moved` a `reference`, por correlação de fase sobre a silhueta.
    Usa só a metade de baixo (pernas e pés), que quase nenhuma peça de cima mexe.
    """
    h = reference.shape[0]
    a = reference[h // 2 :]
    b = moved[h // 2 :]
    fa = np.fft.fft2(a - a.mean())
    fb = np.fft.fft2(b - b.mean())
    cross = fa * np.conj(fb)
    cross /= np.abs(cross) + 1e-9
    corr = np.fft.ifft2(cross).real
    dy, dx = np.unravel_index(int(np.argmax(corr)), corr.shape)
    if dy > a.shape[0] // 2:
        dy -= a.shape[0]
    if dx > a.shape[1] // 2:
        dx -= a.shape[1]
    # Deslocamento grande demais = a IA mudou a pose; melhor não "consertar" e avisar.
    if abs(dy) > 40 or abs(dx) > 40:
        return (0, 0)
    return (int(dy), int(dx))


def shift(array: np.ndarray, dy: int, dx: int, fill: float = 0.0) -> np.ndarray:
    out = np.full_like(array, fill)
    h, w = array.shape[:2]
    ys, yd = (slice(0, h - dy), slice(dy, h)) if dy >= 0 else (slice(-dy, h), slice(0, h + dy))
    xs, xd = (slice(0, w - dx), slice(dx, w)) if dx >= 0 else (slice(-dx, w), slice(0, w + dx))
    out[yd, xd] = array[ys, xs]
    return out


def fill_holes(mask: np.ndarray) -> np.ndarray:
    """Preenche buracos fechados da máscara (áreas da peça que, por acaso, ficaram iguais à base)."""
    image = Image.fromarray((mask * 255).astype(np.uint8)).convert("L")
    padded = Image.new("L", (image.width + 2, image.height + 2), 0)
    padded.paste(image, (1, 1))
    ImageDraw.floodfill(padded, (0, 0), 128)
    outside = np.asarray(padded, dtype=np.uint8)[1:-1, 1:-1] == 128
    return ~outside


def clean_mask(mask: np.ndarray, radius: int = 2) -> np.ndarray:
    """Fecha falhas pequenas e some com ruído solto (abre e fecha a máscara)."""
    size = radius * 2 + 1
    image = Image.fromarray((mask * 255).astype(np.uint8))
    image = image.filter(ImageFilter.MinFilter(size)).filter(ImageFilter.MaxFilter(size))  # abre
    image = image.filter(ImageFilter.MaxFilter(size)).filter(ImageFilter.MinFilter(size))  # fecha
    return np.asarray(image) > 127


def extract_piece(base: np.ndarray, edited: np.ndarray, threshold: float = 0.12) -> np.ndarray:
    """
    Camada RGBA (float 0..1) só com o que a edição mudou em relação à base, já alinhada.
    """
    dy, dx = estimate_shift(green_alpha(base), green_alpha(edited))
    edited = shift(edited, dy, dx, fill=0.0)
    if dy or dx:
        # A faixa que entrou pela borda veio vazia: pinta de verde para continuar "fundo".
        edge = shift(np.ones(edited.shape[:2], dtype=bool), dy, dx, fill=False)
        edited[~edge] = (0.0, 1.0, 0.0)
    alpha = green_alpha(edited)
    difference = np.sqrt(((edited - base) ** 2).sum(axis=-1))
    changed = (difference > threshold) & (alpha > 0.5)
    changed = clean_mask(changed)
    changed = fill_holes(changed) & (alpha > 0.05)
    # Borda suave: a máscara da diferença vezes a opacidade do recorte de verde.
    soft = np.asarray(
        Image.fromarray((changed * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)),
        dtype=np.float32,
    ) / 255.0
    rgba = np.dstack([despill(edited, alpha), np.minimum(soft, alpha)])
    return rgba


def full_layer(rgb: np.ndarray) -> np.ndarray:
    """Corpo inteiro (base ou variação de pele): só tira o fundo verde."""
    alpha = green_alpha(rgb)
    return np.dstack([despill(rgb, alpha), alpha])


def save_webp(rgba: np.ndarray, path: Path) -> dict:
    path.parent.mkdir(parents=True, exist_ok=True)
    data = (np.clip(rgba, 0, 1) * 255).round().astype(np.uint8)
    Image.fromarray(data, "RGBA").save(path, "WEBP", quality=88, method=6)
    ys, xs = np.nonzero(data[..., 3] > 8)
    bbox = [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())] if len(xs) else None
    return {"bbox": bbox, "bytes": path.stat().st_size}


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("entrada", type=Path)
    parser.add_argument("--saida", type=Path, default=Path("public/avatar/anime/v1"))
    parser.add_argument("--limiar", type=float, default=0.12, help="diferença mínima de cor (0..1)")
    args = parser.parse_args(argv)

    base_path = args.entrada / "base.png"
    if not base_path.exists():
        print(f"falta {base_path}", file=sys.stderr)
        return 1
    base = load_rgb(base_path)

    manifest = {"frame": list(FRAME), "layers": []}
    info = save_webp(full_layer(base), args.saida / "body" / "base.webp")
    manifest["layers"].append({"slot": "body", "id": "base", "file": "body/base.webp", "tinted": False, **info})

    skipped = []
    for path in sorted(args.entrada.glob("*.png")):
        if path.stem == "base":
            continue
        piece = parse_piece_name(path.stem)
        if piece is None:
            skipped.append(path.name)
            continue
        edited = load_rgb(path)
        rgba = full_layer(edited) if piece.slot == "skin_tone" else extract_piece(base, edited, args.limiar)
        rel = f"{piece.slot}/{piece.id}.webp"
        info = save_webp(rgba, args.saida / rel)
        manifest["layers"].append({"slot": piece.slot, "id": piece.id, "file": rel, "tinted": piece.tinted, **info})
        print(f"{rel}: {info['bytes'] // 1024} KB, caixa {info['bbox']}")

    (args.saida / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    if skipped:
        print("ignorados (nome fora do padrão):", ", ".join(skipped), file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
