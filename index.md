---
---

<!-- holiday animations: santa in the left margin, tree in the right margin -->
<div id="xmas-santa"></div>
<div id="xmas-tree"></div>

<div class="lab-intro">
  <div>
    <h2 class="lab-lede">수학 모델을 컴퓨터로 정확하고 효율적으로 풀어내는 방법을 연구합니다</h2>
    <p>
      강원대학교 과학계산연구실(Scientific Computing Laboratory)에 오신 것을 환영합니다.
      우리 연구실은 정다래 교수님의 지도 아래 수치해석(Numerical Analysis)을 연구하며,
      새로운 계산 방법을 개발하고 그 정확도와 효율을 분석합니다.
    </p>
  </div>

  {% assign phd = site.members | where: "description", "박사과정" | size %}
  {% assign masters = site.members | where: "description", "석사과정" | size %}
  <dl class="lab-facts">
    <div><dt>지도교수</dt><dd>정다래 교수님</dd></div>
    <div><dt>소속</dt><dd>강원대학교</dd></div>
    <div><dt>연구 분야</dt><dd>수치해석</dd></div>
    <div><dt>구성원</dt><dd>박사과정 {{ phd }}명, 석사과정 {{ masters }}명</dd></div>
    <div><dt>연락처</dt><dd><a href="mailto:ahn96279606@kangwon.ac.kr">ahn96279606@kangwon.ac.kr</a></dd></div>
  </dl>
</div>

{% include section.html %}

<h2 class="lab-heading">둘러보기</h2>
<p>연구실의 연구, 프로젝트, 구성원을 소개합니다.</p>

<ul class="lab-index">
  <li>
    <a href="{{ "research" | relative_url }}">
      <img src="{{ "images/art-research.svg" | relative_url }}" alt="" loading="lazy">
      <span><strong>연구</strong>수치해석을 중심으로 한 연구 주제와 논문을 소개합니다.</span>
      <i class="icon fa-solid fa-arrow-right" aria-hidden="true"></i>
    </a>
  </li>
  <li>
    <a href="{{ "projects" | relative_url }}">
      <img src="{{ "images/art-projects.svg" | relative_url }}" alt="" loading="lazy">
      <span><strong>프로젝트</strong>연구실에서 진행하고 있는 연구 프로젝트를 소개합니다.</span>
      <i class="icon fa-solid fa-arrow-right" aria-hidden="true"></i>
    </a>
  </li>
  <li>
    <a href="{{ "team" | relative_url }}">
      <img src="{{ "images/art-team.svg" | relative_url }}" alt="" loading="lazy">
      <span><strong>구성원</strong>과학계산연구실을 함께 만들어 가는 사람들을 소개합니다.</span>
      <i class="icon fa-solid fa-arrow-right" aria-hidden="true"></i>
    </a>
  </li>
</ul>

{% include section.html %}

<div class="lab-contact">
  <div>
    <h2>연구실에 문의하기</h2>
    <p>연구실에 대해 궁금한 점이 있으면 이메일로 연락 주세요.</p>
  </div>
  <div class="lab-contact-action">
    <a class="lab-button" href="mailto:ahn96279606@kangwon.ac.kr">
      <i class="fa-regular fa-envelope" aria-hidden="true"></i>
      이메일 보내기
    </a>
    <small>ahn96279606@kangwon.ac.kr</small>
  </div>
</div>
