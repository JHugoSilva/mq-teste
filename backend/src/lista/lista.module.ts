import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemListaEntity } from './entities/item-lista.entity.js';
import { HistoricoEntity } from './entities/historico.entity.js';
import { ListaController } from './lista.controller.js';
import { ListaService } from './lista.service.js';
import { SnapshotEntity } from './entities/snapshot.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([ItemListaEntity, HistoricoEntity, SnapshotEntity])],
  controllers: [ListaController],
  providers: [ListaService],
})
export class ListaModule { }