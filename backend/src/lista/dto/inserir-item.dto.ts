import { IsNotEmpty, IsString } from 'class-validator';

export class InserirItemDto {
  @IsString({ message: 'O título deve ser uma string.' })
  @IsNotEmpty({ message: 'O título não pode ser vazio.' })
  titulo!: string;
}