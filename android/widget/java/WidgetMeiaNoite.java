package __PACOTE__;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/* Depois da meia-noite: atualiza os três widgets com a obra do novo dia e agenda a próxima troca. */
public class WidgetMeiaNoite extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        final Context app = ctx.getApplicationContext();
        WidgetDados.agendarMeiaNoite(app);
        WidgetDados.emSegundoPlano(this, new Runnable() {
            @Override public void run() {
                WidgetDados.atualizar(app, WidgetDados.QUADRO, ObraQuadroWidget.class, null);
                WidgetDados.atualizar(app, WidgetDados.PLAQUETA, ObraPlaquetaWidget.class, null);
                WidgetDados.atualizar(app, WidgetDados.CURIOSIDADE, ObraCuriosidadeWidget.class, null);
            }
        });
    }
}
