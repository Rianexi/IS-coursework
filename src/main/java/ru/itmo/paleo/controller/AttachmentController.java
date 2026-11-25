package ru.itmo.paleo.controller;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.Principal;
import org.springframework.http.ContentDisposition;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import ru.itmo.paleo.dto.request.MediaLinkRequest;
import ru.itmo.paleo.service.AccessService;
import ru.itmo.paleo.service.MediaService;

@RestController
@RequestMapping("/api/objects/{objectId}")
class AttachmentController {
    private final AccessService access;
    private final MediaService media;

    AttachmentController(AccessService access, MediaService media) {
        this.access = access;
        this.media = media;
    }

    @PostMapping("/attachments")
    ResponseEntity<Void> upload(Principal principal, @PathVariable int objectId,
        @RequestParam(defaultValue = "0") int restoration, @RequestParam MultipartFile file) throws IOException {
        media.upload(access.actor(principal), objectId, restoration, file);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/media")
    ResponseEntity<Void> addLink(Principal principal, @PathVariable int objectId, @RequestBody MediaLinkRequest request) {
        media.addLink(access.actor(principal), objectId, request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/attachments/{file}")
    ResponseEntity<byte[]> download(Principal principal, @PathVariable int objectId, @PathVariable int file) {
        var attachment = media.attachment(access.actor(principal), objectId, file);
        var disposition = ContentDisposition.attachment().filename(attachment.name(), StandardCharsets.UTF_8).build();
        return ResponseEntity.ok().header("Content-Disposition", disposition.toString())
            .header("Cache-Control", "private, no-store")
            .contentType(MediaType.valueOf(attachment.contentType()))
            .body(attachment.content());
    }
}
