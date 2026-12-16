# -*- coding: utf-8 -*-
"""Сборка артефактов «Тендер-контура».

  1) Пересобирает готовый отчёт из выгрузки:
        python app/tools/build.py report "<файл.xlsx>" "../Отчёт.html"
  2) Пересобирает автономное приложение (один HTML) из app/renderer:
        python app/tools/build.py web

  Без аргументов делает и то, и другое со значениями по умолчанию.
"""
import io
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
PROJ = os.path.dirname(APP)


def rd(path):
    with io.open(path, encoding="utf-8") as f:
        return f.read()


def build_web(out_path):
    html = rd(os.path.join(APP, "renderer", "index.html"))
    css = rd(os.path.join(APP, "renderer", "styles.css"))
    xlsx = rd(os.path.join(APP, "vendor", "xlsx.full.min.js"))
    parts = {
        "model": rd(os.path.join(APP, "renderer", "model.js")),
        "report": rd(os.path.join(APP, "renderer", "report.js")),
        "app": rd(os.path.join(APP, "renderer", "app.js")),
    }
    for name, text in parts.items():
        if "</script" in text.lower():
            raise SystemExit("В %s.js есть </script> — встроить нельзя" % name)

    html = html.replace(
        '<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; '
        'style-src \'self\' \'unsafe-inline\'; script-src \'self\'; img-src \'self\' data:; '
        'frame-src \'self\' data:;">', "")
    html = html.replace('<link rel="stylesheet" href="styles.css">', "<style>\n" + css + "\n</style>")
    html = html.replace('<script src="../vendor/xlsx.full.min.js"></script>',
                        "<script>\n" + xlsx + "\n</script>")
    html = html.replace('<script src="model.js"></script>', "<script>\n" + parts["model"] + "\n</script>")
    html = html.replace('<script src="report.js"></script>', "<script>\n" + parts["report"] + "\n</script>")
    html = html.replace('<script src="app.js"></script>', "<script>\n" + parts["app"] + "\n</script>")
    with io.open(out_path, "w", encoding="utf-8") as f:
        f.write(html)
    print("web  -> %s (%d КБ)" % (out_path, os.path.getsize(out_path) // 1024))


def build_report(src, out_path):
    node = os.environ.get("TENDER_NODE", "node")
    script = os.path.join(HERE, "make-sample.js")
    res = subprocess.run([node, script, src, out_path], capture_output=True, text=True,
                         encoding="utf-8", cwd=APP)
    if res.returncode != 0:
        raise SystemExit("make-sample.js упал:\n" + (res.stderr or ""))
    print("report -> %s" % out_path)
    print(res.stdout.strip())


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"
    if mode in ("all", "report"):
        src = sys.argv[2] if len(sys.argv) > 2 else r"C:\Users\user\Downloads\Под_Индию_2026-10-22.xlsx"
        out = sys.argv[3] if len(sys.argv) > 3 else os.path.join(PROJ, "Отчёт_2026-10-22.html")
        build_report(src, out)
    if mode in ("all", "web"):
        build_web(os.path.join(PROJ, "tender-app.html"))
