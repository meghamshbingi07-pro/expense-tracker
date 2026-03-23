package com.expensetracker.service;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

@Service
public class RealtimeUpdateService {

    private final SimpMessagingTemplate messagingTemplate;

    public RealtimeUpdateService(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    public void publish(String eventType, String details) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("eventType", eventType == null ? "UNKNOWN" : eventType);
        payload.put("details", details == null ? "" : details);
        payload.put("timestamp", java.time.LocalDateTime.now().toString());
        messagingTemplate.convertAndSend("/topic/updates", payload);
    }
}
