import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CriarSnapshotDto {
  @IsString({ message: 'O nome do snapshot deve ser um texto.' })
  @MaxLength(120, { message: 'O nome do snapshot deve ter no máximo 120 caracteres.' })
  nome!: string;
}