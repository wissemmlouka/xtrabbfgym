package com.xtrabbf.premium.media;

import com.xtrabbf.premium.auth.CurrentUser;
import com.xtrabbf.premium.common.ApiException;
import com.xtrabbf.premium.common.AppProperties;
import com.xtrabbf.premium.common.Texts;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import java.util.Iterator;
import java.util.List;
import java.util.UUID;
import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/**
 * Every upload is decoded and written again as a JPEG. That drops EXIF data (often a GPS position) and anything
 * hidden in the file, and guarantees that what we serve really is an image.
 */
@Service
@RequiredArgsConstructor
public class MediaService {

    private static final int MAX_SIDE = 2400;
    private static final long MAX_PIXELS = 60_000_000;

    private final MediaAssetRepository assets;
    private final AppProperties app;

    public record MediaView(UUID id, String url, String originalName, int width, int height, long sizeBytes,
            Instant createdAt) {

        static MediaView of(MediaAsset a) {
            return new MediaView(a.getId(), "/media/" + a.getId(), a.getOriginalName(), a.getWidth(), a.getHeight(),
                    a.getSizeBytes(), a.getCreatedAt());
        }
    }

    @Transactional(readOnly = true)
    public List<MediaView> list() {
        return assets.findAllByOrderByCreatedAtDesc(Limit.of(200)).stream().map(MediaView::of).toList();
    }

    @Transactional
    public MediaView store(MultipartFile file, CurrentUser me) throws IOException {
        BufferedImage image = resize(decode(file.getBytes()));
        UUID id = UUID.randomUUID();
        Files.createDirectories(app.mediaDir());
        Path target = path(id);
        Path temp = Files.createTempFile(app.mediaDir(), "upload", ".tmp");
        try {
            writeJpeg(image, temp);
            Files.move(temp, target, StandardCopyOption.ATOMIC_MOVE);
        } finally {
            Files.deleteIfExists(temp);
        }
        MediaAsset a = new MediaAsset();
        a.setId(id);
        a.setOriginalName(Texts.truncate(name(file), 200));
        a.setWidth(image.getWidth());
        a.setHeight(image.getHeight());
        a.setSizeBytes(Files.size(target));
        a.setUploadedBy(me.getId());
        return MediaView.of(assets.save(a));
    }

    public Path find(UUID id) {
        Path p = path(id);
        if (!Files.isRegularFile(p)) {
            throw ApiException.notFound("Cette image n’existe pas.");
        }
        return p;
    }

    private Path path(UUID id) {
        return app.mediaDir().resolve(id + ".jpg");
    }

    private static String name(MultipartFile f) {
        String n = Texts.line(f.getOriginalFilename());
        return n == null ? "image" : n;
    }

    private static BufferedImage decode(byte[] bytes) throws IOException {
        try (ImageInputStream in = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
            Iterator<ImageReader> readers = ImageIO.getImageReaders(in);
            if (!readers.hasNext()) {
                throw unreadable();
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(in, true, true);
                // Read the header first: a small file can claim gigantic dimensions.
                if ((long) reader.getWidth(0) * reader.getHeight(0) > MAX_PIXELS) {
                    throw ApiException.badRequest("IMAGE_TOO_LARGE", "Cette image est trop grande : 60 millions de pixels au plus.");
                }
                return reader.read(0);
            } catch (IOException | RuntimeException e) {
                if (e instanceof ApiException api) {
                    throw api;
                }
                throw unreadable();
            } finally {
                reader.dispose();
            }
        }
    }

    private static ApiException unreadable() {
        return ApiException.badRequest("IMAGE_UNREADABLE", "Ce fichier n’est pas une image JPEG, PNG ou WebP lisible.");
    }

    private static BufferedImage resize(BufferedImage src) {
        double k = Math.min(1.0, (double) MAX_SIDE / Math.max(src.getWidth(), src.getHeight()));
        int w = Math.max(1, (int) Math.round(src.getWidth() * k));
        int h = Math.max(1, (int) Math.round(src.getHeight() * k));
        BufferedImage out = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = out.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, w, h);
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.drawImage(src, 0, 0, w, h, null);
        g.dispose();
        return out;
    }

    private static void writeJpeg(BufferedImage image, Path target) throws IOException {
        ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
        try (ImageOutputStream out = ImageIO.createImageOutputStream(target.toFile())) {
            ImageWriteParam p = writer.getDefaultWriteParam();
            p.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            p.setCompressionQuality(0.88f);
            writer.setOutput(out);
            writer.write(null, new IIOImage(image, null, null), p);
        } finally {
            writer.dispose();
        }
    }
}
