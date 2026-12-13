# 심장 기기 리콜 아카이브

미국 FDA가 공개한 의료기기 리콜 기록(openFDA) 가운데 심혈관 분야 기록을 모아 보여 주는 학습용 사이트입니다.

## 데이터가 들어오는 방식

1. GitHub Actions가 매주 화요일(한국 시간 12:23)에 `scripts/fetch-data.mjs`를 실행합니다.
2. 스크립트가 FDA에서 세 가지 조회 결과를 받아 `data/recalls.json`에 저장합니다.
3. 같은 실행에서 사이트를 GitHub Pages에 다시 배포합니다.
4. 사이트(`index.html`)는 FDA가 아니라 저장된 `data/recalls.json`을 읽습니다.

사이트 파일을 고쳐서 `main` 브랜치에 올려도 같은 과정이 실행됩니다.

## 처음 한 번 해야 하는 설정

1. 저장소를 **공개(Public)** 로 만듭니다.
2. 저장소 **Settings → Pages → Build and deployment → Source** 를 **GitHub Actions** 로 바꿉니다.
3. 저장소 **Settings → Actions → General → Workflow permissions** 를 **Read and write permissions** 로 바꾸고 저장합니다.
4. 이 폴더의 파일을 `main` 브랜치에 올립니다. `.github` 폴더도 꼭 함께 올려야 합니다.
5. **Actions** 탭에서 "FDA 데이터 갱신과 사이트 배포" 실행이 초록색으로 끝나면 사이트 주소가 표시됩니다.

## 제대로 받았는지 확인하는 법

Actions 탭에서 실행 기록을 열고 **FDA에서 데이터 받기** 단계를 누르면 아래처럼 받은 숫자가 찍혀 있습니다.

```
FDA 갱신일: ...
전체 건수: ...
날짜 수: ...
근본 원인 분류 수: ...
```

## 알아 둘 점

- 공개 저장소에서 60일 동안 활동이 없으면 GitHub이 예약 실행을 자동으로 끕니다. 꺼지면 Actions 탭에서 다시 켤 수 있습니다.
- FDA는 openFDA 자료를 의료 결정이나 경보 용도로 쓰지 말라고 안내합니다. 이 사이트는 학습용 아카이브입니다.
