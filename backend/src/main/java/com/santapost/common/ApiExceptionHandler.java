package com.santapost.common;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
class ApiExceptionHandler {

	record ErrorBody(String code, String message) {
	}

	@ExceptionHandler(ApiException.class)
	ResponseEntity<ErrorBody> api(ApiException e) {
		return ResponseEntity.status(e.status()).body(new ErrorBody(e.code(), e.getMessage()));
	}

	@ExceptionHandler({ MethodArgumentNotValidException.class, HttpMessageNotReadableException.class,
			MethodArgumentTypeMismatchException.class })
	ResponseEntity<ErrorBody> invalid(Exception e) {
		String message = "요청 형식이 올바르지 않아요";
		if (e instanceof MethodArgumentNotValidException v && v.getFieldError() != null) {
			message = v.getFieldError().getField() + ": " + v.getFieldError().getDefaultMessage();
		}
		return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new ErrorBody("INVALID", message));
	}
}
