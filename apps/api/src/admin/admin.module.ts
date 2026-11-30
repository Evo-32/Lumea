import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminGuard } from './admin.guard';
import { DashboardService } from './dashboard.service';

@Module({
  controllers: [AdminController],
  providers: [AdminGuard, DashboardService],
})
export class AdminModule {}
