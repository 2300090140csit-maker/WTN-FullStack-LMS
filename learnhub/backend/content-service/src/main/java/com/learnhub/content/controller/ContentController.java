package com.learnhub.content.controller;

import com.learnhub.content.entity.CourseContent;
import com.learnhub.content.repository.CourseContentRepository;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.*;

@RestController
@RequestMapping("/api/contents")
@Tag(name = "Content", description = "Course videos, PDFs, and documents upload/streaming")
public class ContentController {

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("pdf", "mp4", "webm", "mov", "doc", "docx", "ppt", "pptx", "txt");
    private final CourseContentRepository repo;

    @Value("${upload.dir:./uploads}")
    private String uploadDir;

    public ContentController(CourseContentRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public ResponseEntity<List<CourseContent>> list(@RequestParam(required = false) Long courseId) {
        return ResponseEntity.ok(courseId != null
                ? repo.findByCourseIdOrderBySequenceOrderAscCreatedAtAsc(courseId)
                : repo.findAll());
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CourseContent> upload(
            @RequestParam Long courseId,
            @RequestParam String title,
            @RequestParam(required = false, defaultValue = "") String description,
            @RequestParam(required = false, defaultValue = "PDF") String contentType,
            @RequestParam(required = false, defaultValue = "Module 1") String moduleName,
            @RequestParam(required = false, defaultValue = "1") Integer sequenceOrder,
            @RequestParam(required = false, defaultValue = "15") Integer durationMinutes,
            @RequestParam(required = false) String externalUrl,
            @RequestParam(required = false) MultipartFile file) throws IOException {

        CourseContent content = new CourseContent();
        content.setCourseId(courseId);
        content.setTitle(title);
        content.setDescription(description);
        content.setContentType(contentType.toUpperCase(Locale.ROOT));
        content.setModuleName(moduleName);
        content.setSequenceOrder(sequenceOrder);
        content.setDurationMinutes(durationMinutes);

        if (file != null && !file.isEmpty()) {
            String originalName = Objects.requireNonNullElse(file.getOriginalFilename(), "material.pdf");
            String ext = originalName.contains(".") ? originalName.substring(originalName.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT) : "";
            if (!ALLOWED_EXTENSIONS.contains(ext)) {
                throw new IllegalArgumentException("Unsupported file type: ." + ext + ". Allowed: PDF, MP4, WEBM, DOC, DOCX, PPT, PPTX, TXT");
            }
            Path dir = Paths.get(uploadDir).toAbsolutePath().normalize();
            Files.createDirectories(dir);
            String storedName = UUID.randomUUID() + "_" + originalName.replaceAll("[^a-zA-Z0-9._-]", "_");
            Path target = dir.resolve(storedName);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

            content.setFileName(originalName);
            content.setFilePath(target.toString());
            content.setFileUrl("/api/contents/files/" + storedName);
            content.setFileSize(file.getSize());
        } else if (externalUrl != null && !externalUrl.isBlank()) {
            content.setFileUrl(externalUrl.trim());
            content.setFileName(title);
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(repo.save(content));
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CourseContent> createLink(@RequestBody CourseContent content) {
        if (content.getContentType() == null) content.setContentType("LINK");
        return ResponseEntity.status(HttpStatus.CREATED).body(repo.save(content));
    }

    @GetMapping("/files/{filename}")
    public ResponseEntity<Resource> serveFile(@PathVariable String filename) throws IOException {
        Path file = Paths.get(uploadDir).toAbsolutePath().normalize().resolve(filename).normalize();
        Resource resource = new UrlResource(file.toUri());
        if (!resource.exists() || !resource.isReadable()) {
            return ResponseEntity.notFound().build();
        }
        String contentType = Files.probeContentType(file);
        if (contentType == null) contentType = "application/octet-stream";
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resource.getFilename() + "\"")
                .body(resource);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        repo.findById(id).ifPresent(c -> {
            if (c.getFilePath() != null) {
                try { Files.deleteIfExists(Paths.get(c.getFilePath())); } catch (IOException ignored) {}
            }
            repo.delete(c);
        });
        return ResponseEntity.ok(Map.of("message", "Content deleted"));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleError(IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
    }
}
