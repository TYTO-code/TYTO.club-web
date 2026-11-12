"""Testes do recorte (python3 -m unittest discover scripts/avatar-anime). Imagens sintéticas."""

import sys
import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).parent))
import recortar  # noqa: E402

W, H = recortar.FRAME
GREEN = (0, 255, 0)


def figure(draw: ImageDraw.ImageDraw, dx: int = 0, dy: int = 0) -> None:
    """Boneco simples: cabeça, tronco (regata cinza) e pernas."""
    skin = (230, 190, 160)
    draw.ellipse((216 + dx, 80 + dy, 296 + dx, 180 + dy), fill=skin)
    draw.rectangle((196 + dx, 190 + dy, 316 + dx, 480 + dy), fill=(200, 200, 205))
    draw.rectangle((206 + dx, 480 + dy, 246 + dx, 960 + dy), fill=skin)
    draw.rectangle((266 + dx, 480 + dy, 306 + dx, 960 + dy), fill=skin)
    draw.rectangle((150 + dx, 300 + dy, 170 + dx, 900 + dy), fill=(120, 60, 40))  # algo de cor que não muda


def base_image(dx: int = 0, dy: int = 0) -> Image.Image:
    image = Image.new("RGB", (W, H), GREEN)
    figure(ImageDraw.Draw(image), dx, dy)
    return image


class NomeTest(unittest.TestCase):
    def test_nomes(self):
        self.assertEqual(recortar.parse_piece_name("hair_curly"), recortar.Piece("hair_style", "curly", True))
        self.assertEqual(recortar.parse_piece_name("acc_laurel"), recortar.Piece("accessory", "laurel", False))
        self.assertEqual(recortar.parse_piece_name("acc_cap"), recortar.Piece("accessory", "cap", True))
        self.assertEqual(recortar.parse_piece_name("skin_04").slot, "skin_tone")
        self.assertIsNone(recortar.parse_piece_name("foto do cabelo"))
        self.assertIsNone(recortar.parse_piece_name("hat_x"))


class RecorteTest(unittest.TestCase):
    def test_fundo_verde_vira_transparente(self):
        rgb = np.asarray(base_image(), dtype=np.float32) / 255
        alpha = recortar.green_alpha(rgb)
        self.assertEqual(alpha[5, 5], 0.0)
        self.assertEqual(alpha[300, 256], 1.0)

    def test_extrai_so_a_peca_mesmo_com_deslocamento(self):
        base = np.asarray(base_image(), dtype=np.float32) / 255
        # A "edição" deslocou tudo 4 px para a direita e 3 para baixo e pôs um chapéu vermelho.
        edited_img = base_image(dx=4, dy=3)
        ImageDraw.Draw(edited_img).rectangle((210 + 4, 50 + 3, 302 + 4, 95 + 3), fill=(200, 30, 30))
        edited = np.asarray(edited_img, dtype=np.float32) / 255
        layer = recortar.extract_piece(base, edited)
        alpha = layer[..., 3]
        self.assertGreater(alpha[70, 256], 0.9, "o chapéu entra")
        self.assertLess(alpha[300, 256], 0.1, "o tronco igual à base não entra")
        self.assertLess(alpha[700, 160], 0.1, "a faixa que não mudou não entra (alinhou)")
        self.assertLess(alpha[5, 5], 0.01, "fundo fica transparente")

    def test_preenche_buraco_da_peca(self):
        mask = np.zeros((50, 50), dtype=bool)
        mask[10:40, 10:40] = True
        mask[20:30, 20:30] = False
        self.assertTrue(recortar.fill_holes(mask)[25, 25])
        self.assertFalse(recortar.fill_holes(mask)[2, 2])

    def test_pasta_inteira(self):
        with tempfile.TemporaryDirectory() as tmp:
            src, out = Path(tmp, "in"), Path(tmp, "out")
            src.mkdir()
            base_image().save(src / "base.png")
            hat = base_image()
            ImageDraw.Draw(hat).rectangle((210, 50, 302, 95), fill=(180, 180, 180))
            hat.save(src / "acc_cap.png")
            base_image().save(src / "nome qualquer.png")
            self.assertEqual(recortar.main([str(src), "--saida", str(out)]), 0)
            self.assertTrue((out / "body" / "base.webp").exists())
            self.assertTrue((out / "accessory" / "cap.webp").exists())
            manifest = (out / "manifest.json").read_text()
            self.assertIn('"tinted": true', manifest)


if __name__ == "__main__":
    unittest.main()
