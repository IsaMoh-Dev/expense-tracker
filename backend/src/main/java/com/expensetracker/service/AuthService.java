package com.expensetracker.service;

import com.expensetracker.dto.AuthDtos.*;
import com.expensetracker.exception.BadRequestException;
import com.expensetracker.exception.DuplicateResourceException;
import com.expensetracker.model.User;
import com.expensetracker.repository.UserRepository;
import com.expensetracker.security.CurrentUserService;
import com.expensetracker.security.JwtService;
import com.expensetracker.security.UserPrincipal;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
public class AuthService {

    public static final String DEMO_EMAIL = "demo@ledgerflow.app";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final CurrentUserService currentUserService;
    private final WorkspaceBootstrapService bootstrapService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager,
            CurrentUserService currentUserService,
            WorkspaceBootstrapService bootstrapService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
        this.currentUserService = currentUserService;
        this.bootstrapService = bootstrapService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("An account with this email already exists");
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setCurrency(request.currency() != null && !request.currency().isBlank()
                ? request.currency().trim().toUpperCase()
                : "USD");
        user.setMonthlyIncomeGoal(BigDecimal.ZERO);
        user.setAvatarColor("#6366f1");

        User saved = userRepository.save(user);
        bootstrapService.initializeDefaultsForUser(saved);

        return buildAuthResponse(saved);
    }

    public AuthResponse login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.email().trim().toLowerCase(), request.password()));
        User user = userRepository.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow();
        return buildAuthResponse(user);
    }

    public AuthResponse loginDemo() {
        User demo = userRepository.findByEmailIgnoreCase(DEMO_EMAIL)
                .orElseThrow(() -> new IllegalStateException("Demo user is not initialized"));
        return buildAuthResponse(demo);
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getCurrentProfile() {
        return toProfile(currentUserService.getCurrentUser());
    }

    @Transactional
    public UserProfileResponse updateProfile(UpdateProfileRequest request) {
        User user = currentUserService.getCurrentUser();
        user.setFullName(request.fullName().trim());
        user.setCurrency(request.currency().trim().toUpperCase());
        if (request.monthlyIncomeGoal() != null) {
            user.setMonthlyIncomeGoal(request.monthlyIncomeGoal());
        }
        if (request.avatarColor() != null && !request.avatarColor().isBlank()) {
            user.setAvatarColor(request.avatarColor());
        }
        return toProfile(userRepository.save(user));
    }

    @Transactional
    public void changePassword(ChangePasswordRequest request) {
        User user = currentUserService.getCurrentUser();
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    private AuthResponse buildAuthResponse(User user) {
        UserPrincipal principal = new UserPrincipal(user);
        String token = jwtService.generateToken(principal);
        return new AuthResponse(token, "Bearer", jwtService.getExpirationMs(), toProfile(user));
    }

    public UserProfileResponse toProfile(User user) {
        return new UserProfileResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getCurrency(),
                user.getMonthlyIncomeGoal(),
                user.getAvatarColor(),
                user.getCreatedAt()
        );
    }
}
