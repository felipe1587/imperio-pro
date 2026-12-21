#!/usr/bin/env python3
"""Generate branded, clearly illustrative Imperio Pro telemetry SVGs."""

from __future__ import annotations

import base64
import binascii
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "docs" / "assets"
LOGO = ROOT / "packages" / "vscode-ide-companion" / "assets" / "icon.png"
LOGO_SOURCE = LOGO.with_name("icon.png.base64.txt")
BG = (13, 18, 32, 255)
PANEL = (22, 30, 49, 255)
EDGE = (49, 63, 89, 255)
TEXT = (235, 241, 252, 255)
MUTED = (141, 157, 185, 255)
BLUE = (37, 145, 255, 255)
PURPLE = (161, 117, 255, 255)
PINK = (232, 104, 178, 255)
GREEN = (79, 212, 170, 255)

FONT = {
    "A": "01110/10001/10001/11111/10001/10001/10001", "B": "11110/10001/10001/11110/10001/10001/11110",
    "C": "01111/10000/10000/10000/10000/10000/01111", "D": "11110/10001/10001/10001/10001/10001/11110",
    "E": "11111/10000/10000/11110/10000/10000/11111", "F": "11111/10000/10000/11110/10000/10000/10000",
    "G": "01111/10000/10000/10111/10001/10001/01111", "H": "10001/10001/10001/11111/10001/10001/10001",
    "I": "11111/00100/00100/00100/00100/00100/11111", "J": "00111/00010/00010/00010/10010/10010/01100",
    "K": "10001/10010/10100/11000/10100/10010/10001", "L": "10000/10000/10000/10000/10000/10000/11111",
    "M": "10001/11011/10101/10101/10001/10001/10001", "N": "10001/11001/10101/10011/10001/10001/10001",
    "O": "01110/10001/10001/10001/10001/10001/01110", "P": "11110/10001/10001/11110/10000/10000/10000",
    "Q": "01110/10001/10001/10001/10101/10010/01101", "R": "11110/10001/10001/11110/10100/10010/10001",
    "S": "01111/10000/10000/01110/00001/00001/11110", "T": "11111/00100/00100/00100/00100/00100/00100",
    "U": "10001/10001/10001/10001/10001/10001/01110", "V": "10001/10001/10001/10001/10001/01010/00100",
    "W": "10001/10001/10001/10101/10101/10101/01010", "X": "10001/10001/01010/00100/01010/10001/10001",
    "Y": "10001/10001/01010/00100/00100/00100/00100", "Z": "11111/00001/00010/00100/01000/10000/11111",
    "0": "01110/10001/10011/10101/11001/10001/01110", "1": "00100/01100/00100/00100/00100/00100/01110",
    "2": "01110/10001/00001/00010/00100/01000/11111", "3": "11110/00001/00001/00110/00001/00001/11110",
    "4": "00010/00110/01010/10010/11111/00010/00010", "5": "11111/10000/10000/11110/00001/00001/11110",
    "6": "01110/10000/10000/11110/10001/10001/01110", "7": "11111/00001/00010/00100/01000/01000/01000",
    "8": "01110/10001/10001/01110/10001/10001/01110", "9": "01110/10001/10001/01111/00001/00001/01110",
    "-": "00000/00000/00000/11111/00000/00000/00000", ".": "00000/00000/00000/00000/00000/00110/00110",
    ":": "00000/00110/00110/00000/00110/00110/00000", "/": "00001/00010/00010/00100/01000/01000/10000",
    "|": "00100/00100/00100/00100/00100/00100/00100", " ": "00000/00000/00000/00000/00000/00000/00000",
}


class Canvas:
    def __init__(self, width: int, height: int):
        self.width = width
        self.height = height
        self.data = bytearray(BG * (width * height))

    def pixel(self, x: int, y: int, color):
        if 0 <= x < self.width and 0 <= y < self.height:
            i = (y * self.width + x) * 4
            self.data[i : i + 4] = bytes(color)

    def rect(self, x: int, y: int, width: int, height: int, color, border=None):
        for py in range(max(0, y), min(self.height, y + height)):
            for px in range(max(0, x), min(self.width, x + width)):
                edge = border and (px in (x, x + width - 1) or py in (y, y + height - 1))
                self.pixel(px, py, border if edge else color)

    def line(self, x1: int, y1: int, x2: int, y2: int, color, thickness=2):
        dx, dy = abs(x2 - x1), abs(y2 - y1)
        sx, sy = (1 if x1 < x2 else -1), (1 if y1 < y2 else -1)
        err = dx - dy
        while True:
            for oy in range(-thickness // 2, thickness // 2 + 1):
                for ox in range(-thickness // 2, thickness // 2 + 1):
                    self.pixel(x1 + ox, y1 + oy, color)
            if x1 == x2 and y1 == y2:
                break
            twice = 2 * err
            if twice > -dy:
                err -= dy
                x1 += sx
            if twice < dx:
                err += dx
                y1 += sy

    def text(self, x: int, y: int, value: str, color, scale=1):
        cursor = x
        for char in value.upper():
            glyph = FONT.get(char, FONT[" "]).split("/")
            for row, bits in enumerate(glyph):
                for col, bit in enumerate(bits):
                    if bit == "1":
                        self.rect(cursor + col * scale, y + row * scale, scale, scale, color)
            cursor += 6 * scale

    def logo(self, x: int, y: int, size: int):
        width, height, palette, alpha, pixels = read_indexed_png(LOGO)
        for dy in range(size):
            sy = min(height - 1, dy * height // size)
            for dx in range(size):
                sx = min(width - 1, dx * width // size)
                index = pixels[sy * width + sx]
                rgb = palette[index]
                a = alpha[index] if index < len(alpha) else 255
                self.pixel(x + dx, y + dy, (*rgb, a))

    def save(self, path: Path):
        raw = b"".join(b"\0" + self.data[y * self.width * 4 : (y + 1) * self.width * 4] for y in range(self.height))
        def chunk(kind, payload):
            return struct.pack(">I", len(payload)) + kind + payload + struct.pack(">I", binascii.crc32(kind + payload) & 0xFFFFFFFF)
        png = b"\x89PNG\r\n\x1a\n"
        png += chunk(b"IHDR", struct.pack(">2I5B", self.width, self.height, 8, 6, 0, 0, 0))
        png += chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
        encoded = base64.b64encode(png).decode("ascii")
        svg = (
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.width}" height="{self.height}" '
            f'viewBox="0 0 {self.width} {self.height}" role="img" aria-label="Imperio Pro telemetry">'
            f'<title>Imperio Pro telemetry</title>'
            f'<image width="{self.width}" height="{self.height}" href="data:image/png;base64,{encoded}"/>'
            "</svg>\n"
        )
        path.write_text(svg, encoding="utf-8")


def read_indexed_png(path: Path):
    # icon.png é gerado no empacotamento a partir da fonte texto base64;
    # sem o binário no repo, decodifica a fonte (mesmo PNG indexado).
    data = path.read_bytes() if path.exists() else base64.b64decode(LOGO_SOURCE.read_text())
    pos, palette, alpha, compressed = 8, [], [], bytearray()
    width = height = color_type = None
    while pos < len(data):
        length = struct.unpack(">I", data[pos : pos + 4])[0]
        kind = data[pos + 4 : pos + 8]
        payload = data[pos + 8 : pos + 8 + length]
        pos += 12 + length
        if kind == b"IHDR":
            width, height, depth, color_type, _, _, _ = struct.unpack(">2I5B", payload)
            if depth != 8 or color_type != 3:
                raise ValueError("Expected an 8-bit indexed PNG logo")
        elif kind == b"PLTE":
            palette = [tuple(payload[i : i + 3]) for i in range(0, len(payload), 3)]
        elif kind == b"tRNS":
            alpha = list(payload)
        elif kind == b"IDAT":
            compressed.extend(payload)
        elif kind == b"IEND":
            break
    scan = zlib.decompress(compressed)
    stride, prior, output, offset = width, bytearray(width), bytearray(), 0
    for _ in range(height):
        filter_type = scan[offset]
        row = bytearray(scan[offset + 1 : offset + 1 + stride])
        offset += stride + 1
        for i in range(stride):
            left = row[i - 1] if i else 0
            up = prior[i]
            upper_left = prior[i - 1] if i else 0
            if filter_type == 1:
                row[i] = (row[i] + left) & 255
            elif filter_type == 2:
                row[i] = (row[i] + up) & 255
            elif filter_type == 3:
                row[i] = (row[i] + ((left + up) // 2)) & 255
            elif filter_type == 4:
                p = left + up - upper_left
                pa, pb, pc = abs(p - left), abs(p - up), abs(p - upper_left)
                predictor = left if pa <= pb and pa <= pc else up if pb <= pc else upper_left
                row[i] = (row[i] + predictor) & 255
        output.extend(row)
        prior = row
    return width, height, palette, alpha, output


def header(canvas: Canvas, title: str, subtitle: str):
    canvas.rect(0, 0, canvas.width, 70, PANEL)
    canvas.logo(18, 13, 44)
    canvas.text(76, 17, "IMPERIO PRO", TEXT, 2)
    canvas.text(76, 43, title, BLUE, 1)
    label = "ILLUSTRATIVE - NO LIVE DATA"
    canvas.text(canvas.width - len(label) * 6 - 18, 23, label, MUTED, 1)
    canvas.text(22, 78, subtitle, MUTED, 1)


def card(canvas: Canvas, x: int, y: int, w: int, h: int, label: str, color, points):
    canvas.rect(x, y, w, h, PANEL, EDGE)
    canvas.text(x + 13, y + 12, label, TEXT, 1)
    graph_top, graph_bottom = y + 36, y + h - 12
    for gy in range(graph_top, graph_bottom, 17):
        canvas.line(x + 12, gy, x + w - 12, gy, EDGE, 1)
    coords = [(x + 16 + i * (w - 32) // (len(points) - 1), graph_top + (graph_bottom - graph_top) * v // 100) for i, v in enumerate(points)]
    for a, b in zip(coords, coords[1:]):
        canvas.line(*a, *b, color, 2)


def main():
    ASSETS.mkdir(parents=True, exist_ok=True)
    overview = Canvas(800, 209)
    header(overview, "TELEMETRY / OVERVIEW", "EXAMPLE LAYOUT  |  OPEN TELEMETRY METRICS")
    for i, (label, color, points) in enumerate([
        ("SESSIONS", BLUE, [75, 61, 70, 42, 50, 25, 35, 20]),
        ("TOOL CALLS", PURPLE, [70, 45, 55, 30, 38, 17, 28, 12]),
        ("API REQUESTS", GREEN, [65, 53, 42, 50, 31, 40, 18, 25]),
        ("LATENCY", PINK, [25, 39, 30, 54, 44, 70, 58, 65]),
    ]):
        card(overview, 20 + i * 192, 101, 180, 94, label, color, points)
    overview.save(ASSETS / "monitoring-dashboard-overview.svg")

    metrics = Canvas(800, 242)
    header(metrics, "TELEMETRY / METRICS", "EXAMPLE LAYOUT  |  BUILD A DASHBOARD FROM YOUR EXPORTED METRICS")
    metrics.rect(20, 101, 760, 126, PANEL, EDGE)
    for gy in range(128, 215, 21):
        metrics.line(42, gy, 760, gy, EDGE, 1)
    for color, points in [
        (BLUE, [185, 168, 176, 142, 151, 116, 126, 96, 109, 80, 90]),
        (PURPLE, [145, 153, 130, 139, 111, 120, 98, 105, 75, 84, 68]),
        (GREEN, [201, 188, 194, 173, 180, 159, 165, 141, 149, 128, 137]),
    ]:
        xs = [46 + i * 70 for i in range(len(points))]
        ys = [204 - (point - 68) * 74 // 133 for point in points]
        for i in range(len(points) - 1):
            metrics.line(xs[i], ys[i], xs[i + 1], ys[i + 1], color, 2)
    metrics.text(48, 108, "API REQUESTS", BLUE)
    metrics.text(196, 108, "TOOL CALLS", PURPLE)
    metrics.text(322, 108, "SESSION COUNT", GREEN)
    metrics.save(ASSETS / "monitoring-dashboard-metrics.svg")

    logs = Canvas(800, 239)
    header(logs, "TELEMETRY / LOGS", "EXAMPLE LAYOUT  |  STRUCTURED EVENTS FROM AN IMPERIO PRO SESSION")
    logs.rect(20, 101, 760, 121, PANEL, EDGE)
    logs.text(36, 112, "LEVEL", MUTED)
    logs.text(130, 112, "EVENT", MUTED)
    logs.text(450, 112, "DETAIL", MUTED)
    rows = [("INFO", "SESSION", "INTERACTION STARTED", BLUE), ("INFO", "TOOL CALL", "ACTION RECORDED", PURPLE), ("INFO", "API REQUEST", "MODEL REQUEST RECORDED", GREEN), ("INFO", "SESSION", "INTERACTION COMPLETED", BLUE)]
    for index, (level, event, detail, color) in enumerate(rows):
        y = 139 + index * 20
        logs.line(32, y - 6, 766, y - 6, EDGE, 1)
        logs.text(36, y, level, color)
        logs.text(130, y, event, TEXT)
        logs.text(450, y, detail, MUTED)
    logs.save(ASSETS / "monitoring-dashboard-logs.svg")


if __name__ == "__main__":
    main()
