package ru.itmo.paleo.controller;

import org.postgresql.util.PSQLException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import ru.itmo.paleo.domain.BusinessException;
import ru.itmo.paleo.dto.response.ErrorResponse;

@RestControllerAdvice
class ApiExceptionHandler {
    private static final Logger LOG = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler({org.springframework.http.converter.HttpMessageNotReadableException.class,
        org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class})
    ResponseEntity<ErrorResponse> invalidRequest() {
        return failure(400, "Проверьте формат и типы полей запроса");
    }

    @ExceptionHandler(BusinessException.class)
    ResponseEntity<ErrorResponse> businessFailure(BusinessException error) {
        return failure(error.status(), error.getMessage());
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    ResponseEntity<ErrorResponse> fileTooLarge() {
        return failure(413, "Файл должен занимать до 5 МБ");
    }

    @ExceptionHandler(DataAccessException.class)
    ResponseEntity<ErrorResponse> databaseFailure(DataAccessException error) {
        if (error.getMostSpecificCause() instanceof PSQLException postgres) {
            var code = postgres.getSQLState();
            if ("P0001".equals(code) && postgres.getServerErrorMessage() != null) {
                return failure(400, postgres.getServerErrorMessage().getMessage());
            }
            if (code != null && (code.startsWith("22") || code.startsWith("23") || code.equals("P0002"))) {
                return failure(409, "Проверьте связанные записи и уникальность данных");
            }
        }
        LOG.error("Database operation failed", error);
        return failure(500, "Ошибка при обращении к базе данных");
    }

    private ResponseEntity<ErrorResponse> failure(int status, String message) {
        return ResponseEntity.status(status).body(new ErrorResponse(message));
    }
}
