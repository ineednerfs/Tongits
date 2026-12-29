package com.ineednerfs.tongits;

import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.PublicKey;
import java.security.Signature;
import java.util.Properties;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * Keeps downloaded game versions on the phone and fetches new ones.
 * Plain Java on purpose, so it can be tested without a phone.
 *
 * An update is only used if its signature matches the key that signed the app.
 * If a new version doesn't start properly, after two tries the app goes back to its built-in one.
 */
final class GameStore {
    interface Progress { void at(int percent); }

    private static final long MAX_BYTES = 60L * 1024 * 1024;
    private final File root, state;
    private final String base, bundled;
    private final int shell;
    private final PublicKey key;
    private Properties latest;

    /** base: where updates live, ending in "/". bundled: version inside the app. shell: number of this app build. */
    GameStore(File root, String base, String bundled, int shell, PublicKey key) {
        this.root = root; this.base = base; this.bundled = bundled; this.shell = shell; this.key = key;
        this.state = new File(root, "state.properties");
        root.mkdirs();
    }

    static int compare(String a, String b) {
        String[] x = a.split("\\."), y = b.split("\\.");
        for (int i = 0; i < Math.max(x.length, y.length); i++) {
            int p = i < x.length ? number(x[i]) : 0, q = i < y.length ? number(y[i]) : 0;
            if (p != q) return p < q ? -1 : 1;
        }
        return 0;
    }

    private static int number(String s) { try { return Integer.parseInt(s.trim()); } catch (NumberFormatException e) { return 0; } }

    private static boolean plain(String version) { return version != null && version.matches("[0-9]{1,5}(\\.[0-9]{1,5}){0,3}"); }

    /** Called once per launch. Returns the folder of the version to run, or null for the one inside the app. */
    synchronized File pick() {
        Properties s = read(state);
        String v = s.getProperty("use", "");
        if (!plain(v)) return null;
        File dir = new File(root, v);
        int tries = number(s.getProperty("trying", "0"));
        boolean broken = tries >= 2; // started twice and never reported in
        if (broken) s.setProperty("bad", v);
        if (broken || compare(v, bundled) <= 0 || !new File(dir, "index.html").isFile()) {
            s.remove("use"); s.remove("trying"); write(s); wipe(dir); return null;
        }
        if (!"1".equals(s.getProperty("good"))) { s.setProperty("trying", String.valueOf(tries + 1)); write(s); }
        return dir;
    }

    /** The game started properly, so keep this version. */
    synchronized void started() {
        Properties s = read(state);
        if (s.getProperty("trying") == null) return;
        s.remove("trying"); s.setProperty("good", "1"); write(s);
    }

    /** Looks online. Returns the newer version's details, or null if there is none. */
    Properties check(String running) throws IOException {
        Properties p = new Properties();
        p.load(new StringReader(new String(fetch(base + "update.properties", 64 * 1024, null), StandardCharsets.UTF_8)));
        String v = p.getProperty("version", "").trim();
        if (!plain(v)) throw new IOException("bad version");
        if (compare(v, running) <= 0 || v.equals(read(state).getProperty("bad"))) return null;
        latest = p;
        return p;
    }

    /** True if this update needs a newer app installed, not only new game files. */
    boolean needsApp(Properties p) { return number(p.getProperty("shell", "1")) > shell; }

    /** Downloads, verifies and unpacks the update found by check(). It is used from the next launch. */
    void install(Progress progress) throws Exception {
        Properties p = latest;
        if (p == null) throw new IOException("nothing to install");
        String v = p.getProperty("version").trim();
        byte[] zip = fetch(base + "game.zip", MAX_BYTES, progress), sig = fetch(base + "game.zip.sig", 8192, null);
        Signature s = Signature.getInstance("SHA256withRSA");
        s.initVerify(key); s.update(zip);
        if (!s.verify(sig)) throw new IOException("signature does not match");
        File tmp = new File(root, "incoming"), dir = new File(root, v);
        wipe(tmp); wipe(dir);
        try { unzip(zip, tmp); } catch (IOException e) { wipe(tmp); throw e; }
        // the version inside the signed file must be the one that was offered
        if (!new File(tmp, "index.html").isFile() || !v.equals(text(new File(tmp, "VERSION")).trim())) { wipe(tmp); throw new IOException("incomplete update"); }
        if (!tmp.renameTo(dir)) { wipe(tmp); throw new IOException("could not store update"); }
        synchronized (this) {
            Properties st = read(state);
            String old = st.getProperty("use", "");
            st.setProperty("use", v); st.remove("good"); st.remove("trying"); write(st);
            if (plain(old) && !old.equals(v)) wipe(new File(root, old));
        }
    }

    private static void unzip(byte[] zip, File out) throws IOException {
        String top = out.getCanonicalPath() + File.separator;
        long total = 0;
        try (ZipInputStream in = new ZipInputStream(new ByteArrayInputStream(zip))) {
            byte[] b = new byte[16384];
            for (ZipEntry e; (e = in.getNextEntry()) != null; ) {
                File f = new File(out, e.getName());
                if (!(f.getCanonicalPath() + (e.isDirectory() ? File.separator : "")).startsWith(top)) throw new IOException("bad path");
                if (e.isDirectory()) { f.mkdirs(); continue; }
                f.getParentFile().mkdirs();
                try (OutputStream o = new FileOutputStream(f)) {
                    for (int n; (n = in.read(b)) > 0; ) { if ((total += n) > MAX_BYTES * 2) throw new IOException("too large"); o.write(b, 0, n); }
                }
            }
        }
    }

    private static byte[] fetch(String url, long max, Progress progress) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(10000); c.setReadTimeout(20000); c.setUseCaches(false);
        try {
            if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
            int size = c.getContentLength(), done = 0;
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            try (InputStream in = c.getInputStream()) {
                byte[] b = new byte[16384];
                for (int n; (n = in.read(b)) > 0; ) {
                    o.write(b, 0, n); done += n;
                    if (done > max) throw new IOException("too large");
                    if (progress != null && size > 0) progress.at((int) (done * 100L / size));
                }
            }
            if (size > 0 && done != size) throw new IOException("cut off");
            return o.toByteArray();
        } finally { c.disconnect(); }
    }

    private static String text(File f) throws IOException {
        try (InputStream in = new FileInputStream(f)) { byte[] b = new byte[64]; int n = in.read(b); return n < 0 ? "" : new String(b, 0, n, StandardCharsets.UTF_8); }
    }

    private static Properties read(File f) { Properties p = new Properties(); if (f.isFile()) try (InputStream in = new FileInputStream(f)) { p.load(in); } catch (IOException | IllegalArgumentException ignored) { } return p; }

    private void write(Properties p) {
        File t = new File(root, "state.tmp");
        try (OutputStream o = new FileOutputStream(t)) { p.store(o, null); } catch (IOException e) { return; }
        if (!t.renameTo(state)) { state.delete(); t.renameTo(state); }
    }

    private static void wipe(File f) { File[] a = f.listFiles(); if (a != null) for (File x : a) wipe(x); f.delete(); }
}
