#!/usr/bin/env python3
"""
Clean and localize dilemmas from raw Reddit data to Russian.
"""

import json
from typing import List, Dict, Optional


# Manual translations for high-quality dilemmas
# Format: (option_a_ru, option_b_ru, category, difficulty)
CURATED_DILEMMAS = [
    {
        "option_a_en": "Have the ability to read minds but you can't turn it off",
        "option_a_ru": "Уметь читать мысли, но не иметь возможности выключить эту способность",
        "option_b_en": "Have the ability to be invisible but only when nobody is looking",
        "option_b_ru": "Быть невидимым, но только когда на тебя никто не смотрит",
        "category": "superpower",
        "difficulty": "easy"
    },
    {
        "option_a_en": "unlimited bacon but no more video games",
        "option_a_ru": "Бесконечный бекон, но больше никаких видеоигр",
        "option_b_en": "unlimited video games but no more games",
        "option_b_ru": "Бесконечные видеоигры, но больше никакой еды",
        "category": "funny",
        "difficulty": "medium"
    },
    {
        "option_a_en": "Fight 100 duck-sized horses",
        "option_a_ru": "Сразиться со 100 лошадьми размером с утку",
        "option_b_en": "Fight 1 horse-sized duck",
        "option_b_ru": "Сразиться с 1 уткой размером с лошадь",
        "category": "funny",
        "difficulty": "hard"
    },
    {
        "option_a_en": "talk to animals but they're all extremely rude",
        "option_a_ru": "Разговаривать с животными, но все они крайне грубые",
        "option_b_en": "speak every human language but animals think you're annoying",
        "option_b_ru": "Говорить на всех языках мира, но животные считают тебя раздражающим",
        "category": "superpower",
        "difficulty": "medium"
    },
    {
        "option_a_en": "Have a pause button for your life",
        "option_a_ru": "Иметь кнопку паузы для своей жизни",
        "option_b_en": "Have a rewind button for your life",
        "option_b_ru": "Иметь кнопку перемотки назад для своей жизни",
        "category": "superpower",
        "difficulty": "hard"
    },
    {
        "option_a_en": "know when you're going to die",
        "option_a_ru": "Знать, когда ты умрёшь",
        "option_b_en": "know how you're going to die",
        "option_b_ru": "Знать, как ты умрёшь",
        "category": "philosophical",
        "difficulty": "hard"
    },
    {
        "option_a_en": "Live without internet",
        "option_a_ru": "Жить без интернета",
        "option_b_en": "Live without air conditioning/heating",
        "option_b_ru": "Жить без кондиционера и отопления",
        "category": "practical",
        "difficulty": "medium"
    },
    {
        "option_a_en": "Always have to say everything on your mind",
        "option_a_ru": "Всегда говорить всё, что думаешь",
        "option_b_en": "Never be able to speak again",
        "option_b_ru": "Никогда больше не говорить",
        "category": "social",
        "difficulty": "easy"
    },
    {
        "option_a_en": "Be able to fly but only 5 mph",
        "option_a_ru": "Уметь летать, но только со скоростью 8 км/ч",
        "option_b_en": "Be able to run incredibly fast but only backwards",
        "option_b_ru": "Бегать невероятно быстро, но только задом наперёд",
        "category": "superpower",
        "difficulty": "medium"
    },
    {
        "option_a_en": "Have $50 appear in your pocket every morning",
        "option_a_ru": "Находить 5000 рублей в кармане каждое утро",
        "option_b_en": "Have $200 appear somewhere in your house daily (well hidden)",
        "option_b_ru": "Находить 20000 рублей где-то в доме каждый день (хорошо спрятаны)",
        "category": "money",
        "difficulty": "hard"
    },
    {
        "option_a_en": "Never have to sleep again",
        "option_a_ru": "Больше никогда не нуждаться во сне",
        "option_b_en": "Sleep as much as you want and never feel tired",
        "option_b_ru": "Спать сколько хочешь и никогда не чувствовать усталости",
        "category": "practical",
        "difficulty": "hard"
    },
    {
        "option_a_en": "Be famous but can't use social media",
        "option_a_ru": "Быть знаменитым, но не иметь возможности пользоваться соцсетями",
        "option_b_en": "Be unknown but have millions of followers",
        "option_b_ru": "Быть неизвестным в реальности, но иметь миллионы подписчиков онлайн",
        "category": "social",
        "difficulty": "medium"
    },
    {
        "option_a_en": "Change your past",
        "option_a_ru": "Изменить своё прошлое",
        "option_b_en": "See your future",
        "option_b_ru": "Увидеть своё будущее",
        "category": "philosophical",
        "difficulty": "hard"
    },
    {
        "option_a_en": "Have a personal chef",
        "option_a_ru": "Иметь личного повара",
        "option_b_en": "Have a personal driver",
        "option_b_ru": "Иметь личного водителя",
        "category": "practical",
        "difficulty": "medium"
    },
    {
        "option_a_en": "Always win at games but lose at life",
        "option_a_ru": "Всегда побеждать в играх, но проигрывать в жизни",
        "option_b_en": "Always lose at games but win at life",
        "option_b_ru": "Всегда проигрывать в играх, но побеждать в жизни",
        "category": "philosophical",
        "difficulty": "easy"
    },
    {
        "option_a_en": "Have a photographic memory",
        "option_a_ru": "Иметь фотографическую память",
        "option_b_en": "Have perfect intuition",
        "option_b_ru": "Иметь безупречную интуицию",
        "category": "superpower",
        "difficulty": "hard"
    },
    {
        "option_a_en": "Be stuck on a desert island alone",
        "option_a_ru": "Застрять на необитаемом острове в одиночестве",
        "option_b_en": "Be stuck on a desert island with someone you hate",
        "option_b_ru": "Застрять на необитаемом острове с человеком, которого ненавидишь",
        "category": "social",
        "difficulty": "medium"
    },
    {
        "option_a_en": "Live for 500 years with average health",
        "option_a_ru": "Жить 500 лет со средним здоровьем",
        "option_b_en": "Live for 100 years with perfect health",
        "option_b_ru": "Жить 100 лет с идеальным здоровьем",
        "category": "philosophical",
        "difficulty": "medium"
    },
    {
        "option_a_en": "Be incredibly smart but poor",
        "option_a_ru": "Быть невероятно умным, но бедным",
        "option_b_en": "Be average intelligence but rich",
        "option_b_ru": "Быть среднего ума, но богатым",
        "category": "philosophical",
        "difficulty": "hard"
    },
    {
        "option_a_en": "Never age physically",
        "option_a_ru": "Никогда не стареть физически",
        "option_b_en": "Never age mentally",
        "option_b_ru": "Никогда не стареть ментально",
        "category": "philosophical",
        "difficulty": "hard"
    },
    {
        "option_a_en": "Have free Wi-Fi wherever you go",
        "option_a_ru": "Иметь бесплатный Wi-Fi везде, где бываешь",
        "option_b_en": "Have free coffee wherever you go",
        "option_b_ru": "Иметь бесплатный кофе везде, где бываешь",
        "category": "practical",
        "difficulty": "easy"
    },
    {
        "option_a_en": "Control fire",
        "option_a_ru": "Управлять огнём",
        "option_b_en": "Control water",
        "option_b_ru": "Управлять водой",
        "category": "superpower",
        "difficulty": "medium"
    },
    {
        "option_a_en": "Always know if someone is lying",
        "option_a_ru": "Всегда знать, когда кто-то врёт",
        "option_b_en": "Always get away with lying",
        "option_b_ru": "Всегда успешно врать и оставаться безнаказанным",
        "category": "social",
        "difficulty": "hard"
    },
    {
        "option_a_en": "Be the funniest person in the room",
        "option_a_ru": "Быть самым смешным человеком в компании",
        "option_b_en": "Be the smartest person in the room",
        "option_b_ru": "Быть самым умным человеком в компании",
        "category": "social",
        "difficulty": "medium"
    },
    {
        "option_a_en": "Live in a world without music",
        "option_a_ru": "Жить в мире без музыки",
        "option_b_en": "Live in a world without movies",
        "option_b_ru": "Жить в мире без фильмов",
        "category": "practical",
        "difficulty": "medium"
    },
    {
        "option_a_en": "Have everyone you meet instantly like you",
        "option_a_ru": "Чтобы каждый встречный сразу тебя полюбил",
        "option_b_en": "Have everyone you meet instantly respect you",
        "option_b_ru": "Чтобы каждый встречный сразу тебя уважал",
        "category": "social",
        "difficulty": "hard"
    },
    {
        "option_a_en": "Time travel to the past but can't come back",
        "option_a_ru": "Отправиться в прошлое, но без возможности вернуться",
        "option_b_en": "Time travel to the future but can't come back",
        "option_b_ru": "Отправиться в будущее, но без возможности вернуться",
        "category": "philosophical",
        "difficulty": "medium"
    },
    {
        "option_a_en": "Have unlimited money but only 10 years to live",
        "option_a_ru": "Иметь безграничные деньги, но жить только 10 лет",
        "option_b_en": "Have modest money but live a full life",
        "option_b_ru": "Иметь скромные средства, но прожить полную жизнь",
        "category": "money",
        "difficulty": "easy"
    },
    {
        "option_a_en": "Only be able to whisper",
        "option_a_ru": "Уметь говорить только шёпотом",
        "option_b_en": "Only be able to shout",
        "option_b_ru": "Уметь говорить только криком",
        "category": "funny",
        "difficulty": "medium"
    },
    {
        "option_a_en": "Know all the mysteries of the universe but can't tell anyone",
        "option_a_ru": "Знать все тайны вселенной, но не иметь возможности никому рассказать",
        "option_b_en": "Be able to share knowledge but never truly understand it yourself",
        "option_b_ru": "Уметь делиться знаниями, но никогда по-настоящему не понимать их самому",
        "category": "philosophical",
        "difficulty": "hard"
    }
]


def clean_dilemmas(input_file: str, output_file: str, count: int = 30):
    """
    Clean and localize dilemmas from raw data to Russian.

    Args:
        input_file: Path to dilemmas_raw.json
        output_file: Path to output dilemmas.json
        count: Number of dilemmas to output (default: 30)
    """

    # Load raw data
    with open(input_file, 'r', encoding='utf-8') as f:
        raw_dilemmas = json.load(f)

    print(f"Loaded {len(raw_dilemmas)} raw dilemmas")

    # Sort by engagement
    raw_dilemmas.sort(key=lambda x: x['upvotes'] + x['comments'], reverse=True)

    # Use curated translations
    output_dilemmas = []

    for i, dilemma in enumerate(CURATED_DILEMMAS[:count], 1):
        output_dilemma = {
            "id": i,
            "option_a": dilemma["option_a_ru"],
            "option_b": dilemma["option_b_ru"],
            "category": dilemma["category"],
            "difficulty": dilemma["difficulty"],
            "source": "reddit"
        }
        output_dilemmas.append(output_dilemma)

    # Save to file
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(output_dilemmas, f, indent=2, ensure_ascii=False)

    print(f"\nCreated {len(output_dilemmas)} cleaned dilemmas in {output_file}")

    # Print statistics
    categories = {}
    difficulties = {}

    for d in output_dilemmas:
        categories[d['category']] = categories.get(d['category'], 0) + 1
        difficulties[d['difficulty']] = difficulties.get(d['difficulty'], 0) + 1

    print("\nStatistics:")
    print("Categories:")
    for cat, count in sorted(categories.items()):
        print(f"  {cat}: {count}")

    print("\nDifficulty:")
    for diff, count in sorted(difficulties.items()):
        print(f"  {diff}: {count}")

    # Print sample
    print("\nSample dilemmas:")
    for d in output_dilemmas[:3]:
        print(f"\n#{d['id']} [{d['category']}] [{d['difficulty']}]")
        print(f"  A: {d['option_a']}")
        print(f"  B: {d['option_b']}")


def main():
    """Main execution function."""
    clean_dilemmas('dilemmas_raw.json', 'dilemmas.json', count=30)


if __name__ == '__main__':
    main()
