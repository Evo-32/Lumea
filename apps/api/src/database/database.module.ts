import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseOptions } from './data-source';
import { ENTITIES } from './entities';
import { SeedService } from './seed.service';

@Global()
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        databaseOptions({
          DB_TYPE: config.get('DB_TYPE'),
          DB_PATH: config.get('DB_PATH'),
          DATABASE_URL: config.get('DATABASE_URL'),
          DB_SYNCHRONIZE: config.get('DB_SYNCHRONIZE'),
        }),
    }),
    TypeOrmModule.forFeature(ENTITIES),
  ],
  providers: [SeedService],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}
