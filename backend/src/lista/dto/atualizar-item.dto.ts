import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class AtualizarItemDto {
  @IsString()
  @IsNotEmpty({ message: 'O título não pode ser vazio.' })
  titulo!: string;

  @IsInt()
  @Min(1)
  ordem!: number;
}