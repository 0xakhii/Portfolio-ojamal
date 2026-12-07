# Shared CMake helper for browser demos.
#   include(${CMAKE_CURRENT_LIST_DIR}/../_shared/wasm.cmake)
#   portfolio_wasm_target(<slug> TITLE "..." MODE canvas|console
#       [SDL2] [REQUIRES_WEBGL] [CLI_EXPORT fn] [ACTIONS "Label=id|Label=id"]
#       [ASSETS_DIR dir] [FALLBACK_IMAGE rel/path.svg])
# Output (next to the project): public/index.html, <slug>.js, <slug>.wasm, [<slug>.data]
include_guard(GLOBAL)
set(PF_SHARED_DIR "${CMAKE_CURRENT_LIST_DIR}")

function(portfolio_wasm_target target)
  cmake_parse_arguments(PF "SDL2;REQUIRES_WEBGL" "TITLE;MODE;CLI_EXPORT;ACTIONS;ASSETS_DIR;FALLBACK_IMAGE" "" ${ARGN})
  if(NOT PF_MODE)
    set(PF_MODE canvas)
  endif()
  if(NOT PF_TITLE)
    set(PF_TITLE "${target}")
  endif()
  set(DEMO_SLUG "${target}")
  set(DEMO_TITLE "${PF_TITLE}")
  set(DEMO_MODE "${PF_MODE}")
  set(DEMO_CLI_EXPORT "${PF_CLI_EXPORT}")
  set(DEMO_ACTIONS "${PF_ACTIONS}")
  set(DEMO_FALLBACK "${PF_FALLBACK_IMAGE}")
  if(PF_REQUIRES_WEBGL)
    set(DEMO_REQUIRES_WEBGL "1")
  else()
    set(DEMO_REQUIRES_WEBGL "0")
  endif()

  set(shell_out "${CMAKE_CURRENT_BINARY_DIR}/shell.html")
  configure_file("${PF_SHARED_DIR}/shell.html.in" "${shell_out}" @ONLY)
  set(out_dir "${CMAKE_CURRENT_SOURCE_DIR}/public")

  target_include_directories(${target} PRIVATE "${PF_SHARED_DIR}")
  set_target_properties(${target} PROPERTIES
    SUFFIX ".html"
    RUNTIME_OUTPUT_DIRECTORY "${out_dir}")
  set_property(TARGET ${target} APPEND PROPERTY LINK_DEPENDS "${shell_out}" "${PF_SHARED_DIR}/shell.html.in")

  set(flags -sALLOW_MEMORY_GROWTH=1 -sDYNAMIC_EXECUTION=0 -sENVIRONMENT=web
            -sEXPORTED_RUNTIME_METHODS=ccall -sSTACK_SIZE=1MB)
  if(PF_SDL2)
    target_compile_options(${target} PRIVATE -sUSE_SDL=2)
    list(APPEND flags -sUSE_SDL=2)
  endif()
  target_compile_options(${target} PRIVATE $<$<CONFIG:Release>:-O3>)
  target_link_options(${target} PRIVATE ${flags} --shell-file "${shell_out}"
    $<$<CONFIG:Release>:-O3> $<$<CONFIG:Release>:-sASSERTIONS=0>
    $<$<CONFIG:Debug>:-sASSERTIONS=2> $<$<CONFIG:Debug>:-gsource-map>)
  if(PF_ASSETS_DIR AND EXISTS "${PF_ASSETS_DIR}")
    target_link_options(${target} PRIVATE --preload-file "${PF_ASSETS_DIR}@/assets")
  endif()

  if(PF_FALLBACK_IMAGE)
    add_custom_command(TARGET ${target} POST_BUILD
      COMMAND ${CMAKE_COMMAND} -E copy_if_different "${CMAKE_CURRENT_SOURCE_DIR}/screenshots/${PF_FALLBACK_IMAGE}" "${out_dir}/${PF_FALLBACK_IMAGE}")
  endif()
  add_custom_command(TARGET ${target} POST_BUILD
    COMMAND ${CMAKE_COMMAND} -E copy_if_different "${PF_SHARED_DIR}/host.js" "${out_dir}/host.js"
    COMMAND ${CMAKE_COMMAND} -E copy_if_different "${PF_SHARED_DIR}/host.css" "${out_dir}/host.css"
    COMMAND ${CMAKE_COMMAND} -E rename "${out_dir}/${target}.html" "${out_dir}/index.html"
    COMMENT "Packaging ${target} -> public/")
endfunction()
