#!/usr/bin/env python3
"""Põe os widgets da Galeria de Bolso no projeto Android que o Bubblewrap gera (pasta android/app).
Roda no workflow "Android · app da Play Store", depois de `bubblewrap update` e antes do Gradle.
Copia o código (java/), os recursos (res/) e registra os widgets no AndroidManifest.xml."""
import pathlib, re, shutil, sys

AQUI = pathlib.Path(__file__).resolve().parent
APP = AQUI.parent / "app"
MAIN = APP / "src" / "main"

lancador = next(MAIN.joinpath("java").rglob("LauncherActivity.java"), None)
if not lancador:
    sys.exit("LauncherActivity.java não encontrado: rode bubblewrap update antes")
pacote = re.search(r"^package\s+([\w.]+);", lancador.read_text(), re.M).group(1)
gradle = next((p for p in [APP / "build.gradle", APP / "build.gradle.kts"] if p.exists()), None)
m = gradle and re.search(r"namespace\s*=?\s*['\"]([\w.]+)['\"]", gradle.read_text())
namespace = m.group(1) if m else pacote

for f in sorted(AQUI.joinpath("java").glob("*.java")):
    texto = f.read_text().replace("__PACOTE__", pacote).replace("__NAMESPACE__", namespace)
    (lancador.parent / f.name).write_text(texto)
shutil.copytree(AQUI / "res", MAIN / "res", dirs_exist_ok=True)

manifesto = MAIN / "AndroidManifest.xml"
xml = manifesto.read_text()
if "ObraQuadroWidget" not in xml:
    def receptor(classe, nome):
        return f"""
        <receiver android:name="{pacote}.{classe}" android:label="@string/gb_widget_{nome}_nome" android:exported="true">
            <intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /></intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/gb_widget_{nome}" />
        </receiver>"""
    bloco = "".join(receptor(c, n) for c, n in [("ObraQuadroWidget", "quadro"), ("ObraPlaquetaWidget", "plaqueta"), ("ObraCuriosidadeWidget", "curiosidade")])
    bloco += f'\n        <receiver android:name="{pacote}.WidgetMeiaNoite" android:exported="false" />\n    '
    i = xml.rindex("</application>")
    xml = xml[:i] + bloco + xml[i:]
    manifesto.write_text(xml)
print(f"widgets instalados: pacote {pacote}, namespace {namespace}")
