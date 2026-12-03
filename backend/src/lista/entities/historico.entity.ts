import { Column, Entity, CreateDateColumn, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

export type TipoEventoHistorico =
  | 'CRIACAO'
  | 'EDICAO'
  | 'REMOCAO'
  | 'REORDENACAO'
  | 'SNAPSHOT'
  | 'RESTAURACAO';

@Entity('historico_lista')
export class HistoricoEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 30, default: 'CRIACAO' })
  tipo: TipoEventoHistorico;

  @Column({ type: 'varchar', length: 255 })
  mensagem: string;

  @Column({ type: 'int' })
  ordem: number;

  @CreateDateColumn({ type: 'timestamp' })
  criacao: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  dataAlteracao: Date;
}