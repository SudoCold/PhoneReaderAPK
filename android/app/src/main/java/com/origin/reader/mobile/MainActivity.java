package com.origin.reader.mobile;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(TrackReadingPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
