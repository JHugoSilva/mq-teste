import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export interface SnapshotItem {
  id: number;
  titulo: string;
  ordem: number;
}

@Entity('snapshots_lista')
export class SnapshotEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 120 })
  nome!: string;

  @Column({ type: 'jsonb' })
  itens!: SnapshotItem[];

  @CreateDateColumn({ type: 'timestamp' })
  criadoEm!: Date;
}