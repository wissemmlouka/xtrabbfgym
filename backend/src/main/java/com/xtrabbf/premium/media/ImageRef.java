package com.xtrabbf.premium.media;

/** An image is either a file bundled with the website (/images/name) or an upload (/media/uuid). */
public final class ImageRef {

    public static final String PATTERN = "/images/[a-z0-9-]{1,60}|/media/[0-9a-f-]{36}";
    public static final String MESSAGE = "Choisissez une image depuis la bibliothèque.";

    private ImageRef() {
    }

    public static boolean isValid(String s) {
        return s.matches(PATTERN);
    }
}
