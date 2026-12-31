package com.gamage.sms.controller;

import com.gamage.sms.dto.PayAndEnrollRequest;
import com.gamage.sms.dto.PayAndEnrollResponse;
import com.gamage.sms.dto.PaymentDto;
import com.gamage.sms.service.PaymentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payments")
@Tag(name = "Payments", description = "Course tuition payment and atomic self-enrollment endpoints")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/pay-and-enroll")
    @PreAuthorize("hasAnyRole('STUDENT', 'ADMIN')")
    @Operation(summary = "Pay course fee and atomically enroll student in an open course")
    public ResponseEntity<PayAndEnrollResponse> payAndEnroll(@Valid @RequestBody PayAndEnrollRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(paymentService.payAndEnroll(request));
    }

    @GetMapping
    @Operation(summary = "List payments strictly scoped by current user role")
    public ResponseEntity<List<PaymentDto>> listPayments(
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) Long courseId
    ) {
        return ResponseEntity.ok(paymentService.findAll(studentId, courseId));
    }
}
