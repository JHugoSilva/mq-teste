import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ItemListaEntity } from './lista/entities/item-lista.entity.js';
import { HistoricoEntity } from './lista/entities/historico.entity.js';
import { ListaModule } from './lista/lista.module.js';
import { SnapshotEntity } from './lista/entities/snapshot.entity.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'backend',
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: config.get<number>('DB_PORT', 5432),
        username: config.get<string>('DB_USERNAME', 'marques'),
        password: config.get<string>('DB_PASSWORD', 'marques123'),
        database: config.get<string>('DB_DATABASE', 'lista_db'),
        entities: [ItemListaEntity, HistoricoEntity, SnapshotEntity],
        synchronize: true,
      }),
    }),
    ListaModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }