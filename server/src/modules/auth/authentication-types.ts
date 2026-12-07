import type { User } from '../users/user.entity.js';

// Cho @nestjs/authentication biết kiểu người dùng của ứng dụng:
// @CurrentUser(), AuthenticationContext.user... đều có kiểu User.
declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: User;
  }
}

export {};
