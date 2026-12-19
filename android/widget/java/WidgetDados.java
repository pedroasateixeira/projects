package __PACOTE__;

import __NAMESPACE__.R;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/* Widgets da Galeria de Bolso: a obra do dia na tela inicial.
   Os dados vêm de https://galeriadebolso.com.br/widget/dias.json (a obra de cada data, a mesma do app),
   baixados no máximo a cada 6 horas e guardados no aparelho para funcionar sem internet. */
final class WidgetDados {
    static final String BASE = "https://galeriadebolso.com.br/";
    static final int QUADRO = 0, PLAQUETA = 1, CURIOSIDADE = 2;
    private static final long VALIDADE = 6L * 3600 * 1000;

    private WidgetDados() {}

    static String hoje() { return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date()); }

    private static byte[] baixar(String endereco) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(endereco).openConnection();
        c.setConnectTimeout(5000);
        c.setReadTimeout(6000);
        c.setRequestProperty("User-Agent", "GaleriaDeBolso-Widget");
        try {
            if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
            InputStream in = c.getInputStream();
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            int n;
            while ((n = in.read(b)) > 0) out.write(b, 0, n);
            return out.toByteArray();
        } finally {
            c.disconnect();
        }
    }

    private static byte[] ler(File f) throws Exception {
        java.io.FileInputStream in = new java.io.FileInputStream(f);
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            int n;
            while ((n = in.read(b)) > 0) out.write(b, 0, n);
            return out.toByteArray();
        } finally {
            in.close();
        }
    }

    private static void gravar(File f, byte[] dados) {
        try {
            File tmp = new File(f.getPath() + ".tmp");
            FileOutputStream o = new FileOutputStream(tmp);
            o.write(dados);
            o.close();
            tmp.renameTo(f);
        } catch (Exception ignorado) { }
    }

    /* A obra de hoje, ou null se não houver dados (sem internet na primeira vez). */
    static JSONObject obraDeHoje(Context ctx, boolean podeBaixar) {
        File f = new File(ctx.getFilesDir(), "widget_dias.json");
        String dia = hoje();
        JSONObject dias = null;
        try { if (f.exists()) dias = new JSONObject(new String(ler(f), "UTF-8")).optJSONObject("dias"); } catch (Exception ignorado) { }
        boolean velho = !f.exists() || System.currentTimeMillis() - f.lastModified() > VALIDADE || dias == null || !dias.has(dia);
        if (velho && podeBaixar) {
            try {
                byte[] b = baixar(BASE + "widget/dias.json");
                JSONObject novo = new JSONObject(new String(b, "UTF-8")).optJSONObject("dias");
                if (novo != null) { gravar(f, b); dias = novo; }
            } catch (Exception ignorado) { }
        }
        return dias == null ? null : dias.optJSONObject(dia);
    }

    /* Imagem da obra (480 px), guardada no aparelho. Obras com nudez saem desfocadas. */
    static Bitmap imagem(Context ctx, JSONObject obra, boolean podeBaixar) {
        String rel = obra.optString("i", "");
        if (rel.isEmpty() || "null".equals(rel)) return null;
        File f = new File(ctx.getCacheDir(), "widget_" + obra.optString("id") + ".webp");
        try {
            if (!f.exists()) {
                if (!podeBaixar) return null;
                gravar(f, baixar(BASE + rel));
                limparImagensVelhas(ctx, f);
            }
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inPreferredConfig = Bitmap.Config.RGB_565;
            Bitmap b = BitmapFactory.decodeFile(f.getPath(), o);
            if (b != null && obra.optInt("s", 0) == 1) b = desfocar(b);
            return b;
        } catch (Throwable t) {
            return null;
        }
    }

    private static void limparImagensVelhas(Context ctx, File manter) {
        File[] fs = ctx.getCacheDir().listFiles();
        if (fs == null) return;
        long limite = System.currentTimeMillis() - 3L * 24 * 3600 * 1000;
        for (File x : fs) if (x.getName().startsWith("widget_") && !x.equals(manter) && x.lastModified() < limite) x.delete();
    }

    /* Desfoque simples: reduz muito e amplia de novo, com filtro. */
    static Bitmap desfocar(Bitmap b) {
        int w = Math.max(1, b.getWidth() / 28), h = Math.max(1, b.getHeight() / 28);
        Bitmap p = Bitmap.createScaledBitmap(b, w, h, true);
        return Bitmap.createScaledBitmap(p, Math.max(1, b.getWidth() / 3), Math.max(1, b.getHeight() / 3), true);
    }

    private static int cor(JSONObject obra) {
        try { return Color.parseColor(obra.optString("c", "#6E2438")); } catch (Exception e) { return Color.parseColor("#6E2438"); }
    }

    private static PendingIntent abrir(Context ctx, JSONObject obra, int tipo) {
        String url = BASE + "?origem=widget" + (obra != null ? "#obra-" + obra.optString("id") : "");
        Intent i = new Intent(ctx, LauncherActivity.class);
        i.setAction(Intent.ACTION_VIEW);
        i.setData(Uri.parse(url));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int f = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        return PendingIntent.getActivity(ctx, 900 + tipo, i, f);
    }

    static int layout(int tipo) {
        return tipo == PLAQUETA ? R.layout.gb_widget_plaqueta : tipo == CURIOSIDADE ? R.layout.gb_widget_curiosidade : R.layout.gb_widget_quadro;
    }

    /* Monta o widget. Sem dados ainda: mostra o convite para abrir o app. */
    static RemoteViews montar(Context ctx, int tipo, JSONObject obra, Bitmap img) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), layout(tipo));
        v.setOnClickPendingIntent(R.id.gb_raiz, abrir(ctx, obra, tipo));
        if (obra == null) {
            v.setTextViewText(R.id.gb_titulo, "Galeria de Bolso");
            v.setTextViewText(R.id.gb_info, "Toque para ver a obra do dia");
            if (tipo == CURIOSIDADE) v.setTextViewText(R.id.gb_fato, "Toque para abrir o app. A curiosidade da obra do dia aparece aqui.");
            v.setViewVisibility(R.id.gb_img, View.GONE);
            v.setViewVisibility(R.id.gb_aviso, View.GONE);
            return v;
        }
        boolean sens = obra.optInt("s", 0) == 1;
        String titulo = obra.optString("t"), artista = obra.optString("a"), ano = obra.optString("y");
        if (tipo == CURIOSIDADE) {
            String fato = obra.optString("f", "");
            v.setTextViewText(R.id.gb_fato, fato.isEmpty() ? "Hoje: " + titulo + "." : fato);
            v.setTextViewText(R.id.gb_titulo, titulo);
            v.setTextViewText(R.id.gb_info, artista);
        } else if (tipo == PLAQUETA) {
            v.setTextViewText(R.id.gb_titulo, titulo);
            v.setTextViewText(R.id.gb_info, artista);
            v.setTextViewText(R.id.gb_ano, ano);
        } else {
            v.setTextViewText(R.id.gb_titulo, titulo);
            v.setTextViewText(R.id.gb_info, artista);
        }
        v.setViewVisibility(R.id.gb_aviso, sens ? View.VISIBLE : View.GONE);
        if (img != null) {
            v.setViewVisibility(R.id.gb_img, View.VISIBLE);
            v.setImageViewBitmap(R.id.gb_img, img);
        } else {
            v.setViewVisibility(R.id.gb_img, View.VISIBLE);
            Bitmap liso = Bitmap.createBitmap(8, 8, Bitmap.Config.RGB_565);
            liso.eraseColor(cor(obra));
            v.setImageViewBitmap(R.id.gb_img, liso);
        }
        return v;
    }

    /* Atualiza todos os widgets de um tipo. Primeiro com o que já está no aparelho, depois baixando. */
    static void atualizar(Context ctx, int tipo, Class<?> classe, int[] ids) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        if (ids == null) ids = m.getAppWidgetIds(new ComponentName(ctx, classe));
        if (ids == null || ids.length == 0) return;
        JSONObject guardada = obraDeHoje(ctx, false);
        if (guardada != null) m.updateAppWidget(ids, montar(ctx, tipo, guardada, imagem(ctx, guardada, false)));
        JSONObject obra = obraDeHoje(ctx, true);
        m.updateAppWidget(ids, montar(ctx, tipo, obra, obra == null ? null : imagem(ctx, obra, true)));
    }

    /* Troca a obra logo depois da meia-noite (sem alarme exato: o Android escolhe o minuto). */
    static void agendarMeiaNoite(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Calendar c = Calendar.getInstance();
        c.add(Calendar.DAY_OF_YEAR, 1);
        c.set(Calendar.HOUR_OF_DAY, 0);
        c.set(Calendar.MINUTE, 2);
        c.set(Calendar.SECOND, 0);
        int f = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent pi = PendingIntent.getBroadcast(ctx, 901, new Intent(ctx, WidgetMeiaNoite.class), f);
        am.set(AlarmManager.RTC, c.getTimeInMillis(), pi);
    }

    /* Roda em segundo plano para não travar a tela inicial. */
    static void emSegundoPlano(final android.content.BroadcastReceiver r, final Runnable tarefa) {
        final android.content.BroadcastReceiver.PendingResult pr = r.goAsync();
        new Thread(new Runnable() {
            @Override public void run() {
                try { tarefa.run(); } catch (Throwable ignorado) { } finally { pr.finish(); }
            }
        }).start();
    }
}
