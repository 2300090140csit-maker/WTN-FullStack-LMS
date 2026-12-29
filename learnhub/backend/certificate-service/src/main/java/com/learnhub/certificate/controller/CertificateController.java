package com.learnhub.certificate.controller;

import com.learnhub.certificate.entity.Certificate;
import com.learnhub.certificate.repository.CertificateRepository;
import com.lowagie.text.*;
import com.lowagie.text.Font;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.*;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.web.bind.annotation.*;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/certificates")
@Tag(name = "Certificates", description = "Completion verification and PDF certificate generation")
public class CertificateController {

    private final CertificateRepository certRepo;
    private final JdbcTemplate jdbcTemplate;
    private final KafkaTemplate<String, String> kafkaTemplate;

    public CertificateController(CertificateRepository certRepo, JdbcTemplate jdbcTemplate,
                                 KafkaTemplate<String, String> kafkaTemplate) {
        this.certRepo = certRepo;
        this.jdbcTemplate = jdbcTemplate;
        this.kafkaTemplate = kafkaTemplate;
    }

    @GetMapping
    public ResponseEntity<List<Certificate>> list(@RequestParam(required = false) Long studentId) {
        return ResponseEntity.ok(studentId != null
                ? certRepo.findByStudentIdOrderByIssuedAtDesc(studentId)
                : certRepo.findAll());
    }

    @PostMapping("/generate")
    public ResponseEntity<?> generate(@RequestBody Map<String, Object> body) {
        Long studentId = Long.valueOf(String.valueOf(body.get("studentId")));
        Long courseId = Long.valueOf(String.valueOf(body.get("courseId")));

        var existing = certRepo.findByStudentIdAndCourseId(studentId, courseId);
        if (existing.isPresent()) {
            return ResponseEntity.ok(existing.get());
        }

        Map<String, Object> user = jdbcTemplate.queryForMap("SELECT full_name FROM users WHERE id = ?", studentId);
        Map<String, Object> course = jdbcTemplate.queryForMap("SELECT title, course_code, passing_score FROM courses WHERE id = ?", courseId);

        Integer totalContents = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM course_contents WHERE course_id = ?", Integer.class, courseId);
        Integer completedContents = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM student_progress WHERE student_id = ? AND course_id = ? AND completed = true", Integer.class, studentId, courseId);
        Double quizAvg = jdbcTemplate.queryForObject(
                "SELECT COALESCE(MAX(qa.percentage), 0) FROM quiz_attempts qa JOIN quizzes q ON qa.quiz_id = q.id WHERE qa.student_id = ? AND q.course_id = ?",
                Double.class, studentId, courseId);

        int passingScore = course.get("passing_score") != null ? ((Number) course.get("passing_score")).intValue() : 60;
        boolean lessonsDone = totalContents == null || totalContents == 0 || (completedContents != null && completedContents >= totalContents);
        double score = quizAvg != null && quizAvg > 0 ? quizAvg : (lessonsDone ? 100.0 : 0.0);

        if (!lessonsDone) {
            return ResponseEntity.badRequest().body(Map.of("message", "Please complete all course materials (" + completedContents + "/" + totalContents + ") before generating a certificate."));
        }
        Integer quizCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM quizzes WHERE course_id = ?", Integer.class, courseId);
        if (quizCount != null && quizCount > 0 && score < passingScore) {
            return ResponseEntity.badRequest().body(Map.of("message", "Minimum quiz passing score is " + passingScore + "%. Current best: " + score + "%."));
        }

        Certificate cert = new Certificate();
        cert.setCertificateCode("LH-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        cert.setStudentId(studentId);
        cert.setStudentName(String.valueOf(user.get("full_name")));
        cert.setCourseId(courseId);
        cert.setCourseTitle(String.valueOf(course.get("title")));
        cert.setCourseCode(String.valueOf(course.get("course_code")));
        cert.setFinalScore(Math.round(score * 10.0) / 10.0);

        Certificate saved = certRepo.save(cert);
        try {
            String json = String.format("{\"userId\":%d,\"title\":\"Certificate Issued\",\"message\":\"Congratulations! Your certificate for %s (%s) is ready to download.\",\"type\":\"CERTIFICATE\"}",
                    studentId, saved.getCourseTitle().replace("\"", ""), saved.getCertificateCode());
            kafkaTemplate.send("learnhub-notifications", json);
        } catch (Exception ignored) {}

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable Long id) {
        Certificate cert = certRepo.findById(id).orElseThrow(() -> new IllegalArgumentException("Certificate not found"));

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document doc = new Document(PageSize.A4.rotate(), 50, 50, 50, 50);
        PdfWriter writer = PdfWriter.getInstance(doc, out);
        doc.open();

        Color klRed = new Color(169, 0, 0);
        Color charcoal = new Color(55, 67, 72);
        Color gold = new Color(240, 165, 0);
        Color darkText = new Color(85, 85, 85);

        PdfContentByte cb = writer.getDirectContent();
        cb.setColorStroke(klRed);
        cb.setLineWidth(6);
        cb.rectangle(24, 24, PageSize.A4.getHeight() - 48, PageSize.A4.getWidth() - 48);
        cb.stroke();
        cb.setColorStroke(gold);
        cb.setLineWidth(2);
        cb.rectangle(34, 34, PageSize.A4.getHeight() - 68, PageSize.A4.getWidth() - 68);
        cb.stroke();

        Font brandFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20, klRed);
        Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 34, charcoal);
        Font subFont = FontFactory.getFont(FontFactory.HELVETICA, 14, darkText);
        Font nameFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 28, klRed);
        Font courseFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 22, charcoal);
        Font metaFont = FontFactory.getFont(FontFactory.HELVETICA, 11, darkText);

        Paragraph pBrand = new Paragraph("LEARNHUB — LEARNING MANAGEMENT SYSTEM", brandFont);
        pBrand.setAlignment(Element.ALIGN_CENTER);
        pBrand.setSpacingBefore(30);
        doc.add(pBrand);

        Paragraph pTitle = new Paragraph("CERTIFICATE OF COMPLETION", titleFont);
        pTitle.setAlignment(Element.ALIGN_CENTER);
        pTitle.setSpacingBefore(24);
        doc.add(pTitle);

        Paragraph pThis = new Paragraph("This is to certify that", subFont);
        pThis.setAlignment(Element.ALIGN_CENTER);
        pThis.setSpacingBefore(26);
        doc.add(pThis);

        Paragraph pName = new Paragraph(cert.getStudentName().toUpperCase(), nameFont);
        pName.setAlignment(Element.ALIGN_CENTER);
        pName.setSpacingBefore(12);
        doc.add(pName);

        Paragraph pComp = new Paragraph("has successfully completed the academic course", subFont);
        pComp.setAlignment(Element.ALIGN_CENTER);
        pComp.setSpacingBefore(18);
        doc.add(pComp);

        Paragraph pCourse = new Paragraph(cert.getCourseTitle() + " (" + cert.getCourseCode() + ")", courseFont);
        pCourse.setAlignment(Element.ALIGN_CENTER);
        pCourse.setSpacingBefore(10);
        doc.add(pCourse);

        Paragraph pScore = new Paragraph("Final Achievement Score: " + cert.getFinalScore() + "%", subFont);
        pScore.setAlignment(Element.ALIGN_CENTER);
        pScore.setSpacingBefore(16);
        doc.add(pScore);

        String dateStr = cert.getIssuedAt() != null ? cert.getIssuedAt().format(DateTimeFormatter.ofPattern("dd MMMM yyyy")) : "";
        Paragraph pMeta = new Paragraph("Certificate ID: " + cert.getCertificateCode() + "   |   Issued On: " + dateStr, metaFont);
        pMeta.setAlignment(Element.ALIGN_CENTER);
        pMeta.setSpacingBefore(48);
        doc.add(pMeta);

        PdfPTable sigTable = new PdfPTable(2);
        sigTable.setWidthPercentage(75);
        sigTable.setSpacingBefore(36);
        PdfPCell c1 = new PdfPCell(new Phrase("_________________________\nAcademic Controller\nLearnHub LMS", metaFont));
        PdfPCell c2 = new PdfPCell(new Phrase("_________________________\nCourse Coordinator\nDepartment of CSE", metaFont));
        c1.setBorder(Rectangle.NO_BORDER); c1.setHorizontalAlignment(Element.ALIGN_CENTER);
        c2.setBorder(Rectangle.NO_BORDER); c2.setHorizontalAlignment(Element.ALIGN_CENTER);
        sigTable.addCell(c1); sigTable.addCell(c2);
        doc.add(sigTable);

        doc.close();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=LearnHub-Certificate-" + cert.getCertificateCode() + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(out.toByteArray());
    }
}
