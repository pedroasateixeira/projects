package __PACOTE__;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.os.Bundle;

/* Widget "Curiosidade" da Galeria de Bolso (ver WidgetDados). */
public class ObraCuriosidadeWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(final Context ctx, AppWidgetManager m, final int[] ids) {
        final Context app = ctx.getApplicationContext();
        WidgetDados.agendarMeiaNoite(app);
        WidgetDados.emSegundoPlano(this, new Runnable() {
            @Override public void run() { WidgetDados.atualizar(app, WidgetDados.CURIOSIDADE, ObraCuriosidadeWidget.class, ids); }
        });
    }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager m, int id, Bundle opcoes) {
        onUpdate(ctx, m, new int[] { id });
    }

    @Override
    public void onEnabled(Context ctx) {
        WidgetDados.agendarMeiaNoite(ctx.getApplicationContext());
    }
}
