import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('itens_lista')
export class ItemListaEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 255 })
  titulo: string;

  @Column({ type: 'int' })
  ordem!: number;
}