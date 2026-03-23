package com.expensetracker.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.expensetracker.model.ActivityEvent;
import com.expensetracker.model.User;
import com.expensetracker.repository.ActivityEventRepository;

@Service
public class ActivityService {

    private final ActivityEventRepository activityEventRepository;
    private final RealtimeUpdateService realtimeUpdateService;

    public ActivityService(ActivityEventRepository activityEventRepository, RealtimeUpdateService realtimeUpdateService) {
        this.activityEventRepository = activityEventRepository;
        this.realtimeUpdateService = realtimeUpdateService;
    }

    public void log(User user, String eventType, String details) {
        ActivityEvent event = new ActivityEvent();
        event.setUser(user);
        event.setEventType(eventType);
        event.setDetails(details);
        activityEventRepository.save(event);
        realtimeUpdateService.publish(eventType, details);
    }

    public List<ActivityEvent> getRecent(Long userId) {
        return activityEventRepository.findTop20ByUserIdOrderByCreatedAtDesc(userId);
    }
}
