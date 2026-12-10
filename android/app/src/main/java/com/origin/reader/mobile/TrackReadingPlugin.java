package com.origin.reader.mobile;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "TrackReading")
public class TrackReadingPlugin extends Plugin {
    private static volatile String title;
    private static volatile boolean resumed;

    static String currentTitle() {
        return resumed ? title : null;
    }

    @PluginMethod
    public void setTitle(PluginCall call) {
        title = call.getString("title");
        call.resolve();
    }

    @Override
    protected void handleOnResume() {
        resumed = true;
    }

    @Override
    protected void handleOnPause() {
        resumed = false;
    }

    @Override
    protected void handleOnDestroy() {
        resumed = false;
        title = null;
    }
}
